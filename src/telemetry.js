// Research pilot: no cookies, persistent IDs, names, messages or location.
const reporting = (() => {
  const endpoint = 'https://script.google.com/macros/s/AKfycbwpI7cSVyW25K2HQw9G9IVb_IMLrF-NQ2FGIjIKSh0y74L_DQiycjlUhRmMoZTinRDm/exec';
  const enabled = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint) && location.protocol === 'https:';
  let allowed = enabled, current = null, ordinal = 0;
  // Memory only. A rejected request may be retried once with the SAME UUID.
  // An opaque no-cors response is not a delivery receipt; never retry fulfilled requests.
  const pending = new Map();
  function runId() {
    if(typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    // Some secure mobile WebViews expose getRandomValues but not randomUUID.
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
    const h=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
  }
  function deliver(entry) {
    if(!allowed || !pending.has(entry.id) || entry.sending || entry.attempts>=2) return;
    if(entry.attempts && (document.hidden || window.navigator?.onLine===false)) return;
    entry.sending=true;entry.attempts++;
    function failed() {
      entry.sending=false;
      if(!pending.has(entry.id))return;
      if(entry.attempts>=2){pending.delete(entry.id);return}
      // Safari/older clients may reject a keepalive request. Try ordinary fetch while active.
      if(!document.hidden && window.navigator?.onLine!==false) deliver(entry);
    }
    try {
      Promise.resolve(fetch(endpoint,{method:'POST',mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',
        keepalive:entry.attempts===1,headers:{'Content-Type':'text/plain;charset=UTF-8'},body:entry.body}))
        .then(()=>pending.delete(entry.id),failed);
    } catch {failed()}
  }
  function flush() {if(allowed) for(const entry of pending.values())deliver(entry)}

  const notice = () => {
    for (const el of document.querySelectorAll('.telemetryNotice')) {
      el.hidden = !enabled;
      const t=el.querySelector('.telemetryToggle');
      t.textContent = allowed ? 'Turn off' : 'Turn on';
      t.setAttribute('aria-pressed', String(allowed));
      el.querySelector('.telemetryLabel').textContent = allowed ?
        'Sends timing and scores to our private Google sheet to balance difficulty. No names.' : 'Gameplay reporting is off.';
    }
  };
  function start() {
    ordinal++;
    current = null;
    if(!allowed) return;
    try {
      const id = runId();
      current = {v:1, id, run:Math.min(ordinal,9899), device:touch()?'touch':'other', rounds:[]};
    } catch {} // Reporting must never prevent gameplay, including unsupported browser crypto.
  }
  function round(r, gap, target) {
    if(current) current.rounds.push({target, ms:r.ms, score:r.points, gap, reveal:r.bonus?'full':r.base>=990?'glimpse':'none'});
  }
  function finish(status) {
    const payload = current; current = null;
    if(!allowed || !payload) return;
    payload.status = payload.rounds.length === 10 ? 'complete' : status;
    if(pending.size>=4)pending.delete(pending.keys().next().value);
    const entry={id:payload.id,body:JSON.stringify(payload),attempts:0,sending:false};
    pending.set(entry.id,entry);deliver(entry);
  }
  function bind() {
    document.getElementById('stage')?.setAttribute('data-reporting', String(enabled));
    for (const el of document.querySelectorAll('.telemetryToggle')) el.onclick=()=> {allowed = !allowed; if(!allowed){current=null;pending.clear()} notice()};
    window.addEventListener('pagehide',()=>finish('abandoned'));
    window.addEventListener('online',flush);
    document.addEventListener?.('visibilitychange',()=>{if(!document.hidden)flush()});
    notice();
  }
  return {start,round,finish,bind,enabled};
})();
