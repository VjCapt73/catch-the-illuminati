/** @OnlyCurrentDoc */
// Catch the Illuminati — Telemetry Receiver (PropertiesService Buffer, Pilot Build)
// Live writes stay inside ScriptProperties. No doGet / public read endpoint.
// Manual owner-only export runs inside the bound Sheet editor.
// clearBufferedTelemetry() intentionally removed for the bounded 10-50-player pilot.

const HEADERS = ['day_utc', 'run_id', 'run_ordinal', 'device', 'status', 'rounds', 'total', 'round_data_json'];
const COURSE = [3500, 2500, 4000, 3000, 4500, 2500, 3500, 4500, 3000, 4000];

const KEY_PREFIX = 'r:';
const MAX_BODY_CHARS = 8192;
const MAX_RUNS = 500;          // Conservative cap for 10-50 players
const MAX_BYTES = 400000;      // Conservative cap under Google's 500 KB property-store quota
const MAX_VALUE_BYTES = 8500;  // Safety margin under Google's 9 KB per-value quota

function valid(p) {
  const keys = (o, k) =>
    o &&
    typeof o === 'object' &&
    !Array.isArray(o) &&
    Object.keys(o).sort().join(',') === k.split(',').sort().join(',');

  if (
    !keys(p, 'v,id,run,device,status,rounds') ||
    p.v !== 1 ||
    typeof p.id !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(p.id)
  ) {
    return false;
  }

  if (
    !Number.isInteger(p.run) || p.run < 1 || p.run > 9999 ||
    !['touch', 'other'].includes(p.device) ||
    !['complete', 'abandoned'].includes(p.status) ||
    !Array.isArray(p.rounds) ||
    p.rounds.length > 10
  ) {
    return false;
  }

  // Allow 10-round completes and 0-to-9-round abandons (retains zero-round abandoned sessions)
  if (p.status === 'complete' && p.rounds.length !== 10) return false;
  if (p.status === 'abandoned' && p.rounds.length === 10) return false;

  let cumulative = 0;
  let prior = 0;
  let hasGap = null;

  return p.rounds.every((r, i) => {
    if (!keys(r, 'target,ms,score,gap,reveal') || r.target !== COURSE[i]) return false;
    if (r.ms !== null && (!Number.isInteger(r.ms) || r.ms < 250 - r.target || r.ms > 10000 - r.target)) {
      return false;
    }

    const base = r.ms === null ? 0 : Math.max(0, 1000 - Math.abs(r.ms));
    const score = base + (base >= 995 ? 10 : 0);
    if (r.score !== score || r.reveal !== (base >= 995 ? 'full' : base >= 990 ? 'glimpse' : 'none')) {
      return false;
    }

    cumulative += score;
    if (hasGap === null) hasGap = r.gap !== null;
    if (hasGap !== (r.gap !== null)) return false;

    if (hasGap) {
      if (!Number.isInteger(r.gap)) return false;
      const other = cumulative - r.gap;
      if (other - prior < 0 || other - prior > 1010) return false;
      prior = other;
    }
    return true;
  });
}

function doPost(e) {
  const out = s => ContentService.createTextOutput(s);
  let p;

  try {
    if (!e || !e.postData || typeof e.postData.contents !== 'string') return out('invalid');
    const body = e.postData.contents;
    if (body.length > MAX_BODY_CHARS) return out('invalid');
    p = JSON.parse(body);
    if (!valid(p)) return out('invalid');
  } catch (_) {
    return out('invalid');
  }

  const runId = p.id.toLowerCase();
  const key = KEY_PREFIX + runId;
  const total = p.rounds.reduce((s, r) => s + r.score, 0);
  const record = JSON.stringify([
    Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM-dd'),
    runId,
    p.run,
    p.device,
    p.status,
    p.rounds.length,
    total,
    JSON.stringify(p.rounds)
  ]);

  const entryBytes = key.length + record.length;
  if (entryBytes > MAX_VALUE_BYTES) return out('invalid');

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return out('busy');

  try {
    const props = PropertiesService.getScriptProperties();
    const allProps = props.getProperties();

    // O(1) duplicate check on normalized lowercase UUID
    if (Object.prototype.hasOwnProperty.call(allProps, key)) {
      return out('duplicate');
    }

    // Calculate capacity directly from actual stored entries (no _meta counter)
    let runCount = 0;
    let totalBytes = 0;
    for (const k in allProps) {
      if (!Object.prototype.hasOwnProperty.call(allProps, k)) continue;
      totalBytes += k.length + String(allProps[k]).length;
      if (k.startsWith(KEY_PREFIX)) runCount++;
    }

    if (runCount >= MAX_RUNS || totalBytes + entryBytes > MAX_BYTES) {
      return out('capacity');
    }

    props.setProperty(key, record);
    return out('ok');
  } catch (_) {
    return out('error');
  } finally {
    lock.releaseLock();
  }
}

/**
 * Owner-only: Run manually from the bound Sheet's Apps Script editor.
 * Acquires the script lock BEFORE any Sheet read/write and flushes before unlocking.
 * Appends new buffered runs to 'Gameplay' (idempotent; never clears ScriptProperties).
 */
function exportTelemetryToSheet() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) {
    throw new Error('Could not acquire script lock. Retry in a moment.');
  }

  let exported = 0;
  let skipped = 0;

  try {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    if (!book) throw new Error('Run exportTelemetryToSheet() manually from the bound Sheet editor.');

    const tab = book.getSheetByName('Gameplay') || book.insertSheet('Gameplay');
    if (tab.getLastRow() === 0) tab.appendRow(HEADERS);

    const existingIds = new Set();
    const lastRow = tab.getLastRow();
    if (lastRow > 1) {
      const col = tab.getRange(2, 2, lastRow - 1, 1).getValues();
      for (let i = 0; i < col.length; i++) {
        if (col[i][0]) existingIds.add(String(col[i][0]).toLowerCase());
      }
    }

    const allProps = PropertiesService.getScriptProperties().getProperties();
    const rowsToAppend = [];
    for (const k in allProps) {
      if (!Object.prototype.hasOwnProperty.call(allProps, k) || !k.startsWith(KEY_PREFIX)) continue;
      const runId = k.slice(KEY_PREFIX.length);
      if (existingIds.has(runId)) {
        skipped++;
        continue;
      }
      rowsToAppend.push(JSON.parse(allProps[k]));
      exported++;
    }

    if (rowsToAppend.length > 0) {
      tab.getRange(lastRow + 1, 1, rowsToAppend.length, HEADERS.length).setValues(rowsToAppend);
    }

    SpreadsheetApp.flush();
    Logger.log('Export complete. Added: %s | Skipped (already in sheet): %s', exported, skipped);
  } finally {
    lock.releaseLock();
  }
}

