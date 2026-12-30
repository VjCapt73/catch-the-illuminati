# Catch the Illuminati

An esports-inspired, local ten-round timing duel designed for an event booth. Every player faces the same fixed sequence of timing targets. The challenge rewards precision under pressure and head-to-head comparison; it is independent of any team, league or commercial game. Align a moving ring with a rotating triangle, earn points for precision and try to beat the previous player's score. A live running comparison and a local top-ten leaderboard give subsequent players a reason to compete.

## Play

1. Download and extract the release, then open `Catch_The_Illuminati_QA.html` in a modern browser (Chrome or Edge recommended).
2. Select **Start Game**. On a desktop, click the playfield or press Space when the centers align. On a touch device, tap the playfield. Release the input before the next round. The countdown is 3–2–1–GO.
3. Complete ten rounds. Review the result and your round-by-round comparison, optionally choose a preset message and select **Next Player**. Final navigation unlocks after 1.5 seconds; stray Space or Escape cannot advance the result. After 30 seconds of visible inactivity the booth returns to its menu. Keep the same tab open for the previous player's challenge.
4. Open **Top 10** to view local completed-run scores. The first player sets the target.

No installation, internet access, server, account, package manager or payment is required to play the downloaded HTML. It contains the graphics, fonts and audio it needs. JavaScript must be enabled. Sound starts after user interaction.

## Gameplay

- Ten rounds with varying timing targets (2.5–4.5 seconds).
- Points reward accuracy. A timeout at ten seconds scores zero.
- Base scores of 990–994 trigger a brief eye cue. Base scores of 995–1000 trigger the full Watcher reveal and a ten-point bonus.
- Maximum possible score is 10,100 per completed run.
- Choose one of four optional preset messages, or leave none.

## Booth operation

- Use the audio toggle and music volume slider to adjust the sound.
- Select the spectator-window icon to open a read-only display for a second screen. The browser must allow the popup. This display mirrors the player's rendered gameplay and Watcher animation, plus its score HUD and a local leaderboard. Use the fullscreen control, or F on a desktop.
- Select **Pause (Esc)** at the bottom right (or press Escape during a run on a desktop). Select **Resume** to continue from the paused instant or **End Run** to discard the unfinished run; completed scores remain saved. Switching away from an active game pauses it and requires explicit Resume; hidden time is excluded from the result idle timer. Browser-managed navigation warnings have platform limitations.
- Completed-run scores and the player counter use local browser storage when available. The previous player's detailed challenge is kept in the active tab. Use a dedicated browser profile and the same HTML filename throughout the event. Storage may differ between browsers and local-file URLs.
- To reset the session and leaderboard, open **Top 10 → Operator reset → Clear scores** and confirm. There is no PIN. Reserve this action for the operator.
- If local storage is blocked, the current session can still operate, but persistence must not be assumed.

## Source and build

The delivered HTML is already built. To recreate it from the supplied source, use Python 3.11 and run the following from this directory (no Python packages required).

```sh
python build.py
```

On systems with a separate Python 3 command, use `python3 build.py`. This writes `Catch_The_Illuminati_QA.html` in the same directory. Open that file in a browser.

| File | Purpose |
| --- | --- |
| `Catch_The_Illuminati_QA.html` | Standalone playable release |
| `src/index.html` | Game markup |
| `src/style.css` | Responsive layout and visual styles |
| `src/game.js` | Scoring, input, rounds, local storage, sound and handoffs |
| `src/scenery.js` | Original procedural graphics and animations |
| `src/*.pcm` | Ready-to-use game audio (mono 24 kHz, signed little-endian 16-bit) |
| `src/fonts/` | Bundled fonts and license notices |
| `build.py` | Offline single-file build |
| `score.py` | Original music synthesis source, retained for provenance |
| `DEVELOPMENT.md` | Development approach and JetBrains contribution |
| `LICENSE`, `THIRD_PARTY_NOTICES.md` | Code license and separate asset terms |
| `SHA256SUMS` | Integrity manifest of the repository files |

The pre-rendered PCM assets are sufficient to build and run the approved game. Audio synthesis is optional and is unnecessary for installation. The music authoring script uses NumPy and SciPy and overwrites the music PCM if executed; it is supplied for source transparency, and the frozen asset should be retained when reproducing the release.

Expected SHA-256 of the playable HTML:

```
b297ec81e2b80752bffa823362ec2177b7a22bcf15c1172e1f23daf22c9390fa
```

Verify the repository file manifest with `sha256sum -c SHA256SUMS` where available, or use an equivalent SHA-256 utility.

## Testing and limits

Previously recorded QA included simulated precision thresholds, ten-round scoring, handoffs, responsive viewport bounds and browser controls in Chromium. The two demonstration clips use scripted input to show the reward tiers. Real-world touchscreen latency, browser compatibility beyond the tested environment and continuous booth endurance remain dependent on the actual device. Test the target booth hardware before an event. No network services or player accounts are required for gameplay. The optional online playtest reporting configuration is documented below.

See THIRD_PARTY_NOTICES.md for audio and font attribution.

On Windows PowerShell, verify the frozen HTML with:

```powershell
Get-FileHash .\Catch_The_Illuminati_QA.html -Algorithm SHA256
```

## Gameplay research pilot

The production reporting client is configured with the existing reviewed HTTPS pilot receiver. On HTTPS, a visible notice explains the default-enabled gameplay statistics; players can turn reporting off before starting or handing off. Downloaded HTML works offline and does not report. The private sheet stores day, a random per-run ID, in-tab run ordinal, input-device category, completion status and round timing, score and cumulative gap. No names, messages, contacts, location, persistent user identifier or IP are intentionally stored. GitHub Pages logs visitor IPs for security; Google may process connection metadata and maintain service logs. See their privacy policies. Reports are untrusted self-reported data. Rejected requests may be retried once with the same random run ID while foreground and online; turning reporting off clears unsent packets. Already-sent packets cannot be recalled.

The receiver is a bounded pilot, not a trusted leaderboard: 500 buffered runs or the conservative storage cap, whichever occurs first. Owner manually exports to a restricted Sheet; no public read endpoint or automatic export. Test traffic from previous development is excluded by the operator before research analysis. The production build uses ordinary random run IDs and sequential in-tab ordinals, and remains local/offline when downloaded.

## Final production build

The YOU and PREVIOUS values now show the matching individual round, with the cumulative lead in the center. The optional four message buttons remain on the result screen. The HTTPS telemetry pilot includes a secure UUID fallback and a single bounded retry of rejected sends using the same ID. See telemetry/SETUP.md for deployment limitations. The local score and reveal thresholds are unchanged. The single bottom-right Pause (Esc) control replaces the previous End Run button and shortcut caption. The existing HTML filename is retained for launch URL continuity; it is the production build, not a test-mode build. See RELEASE_VERIFICATION.md for the exact evidence and limits.
