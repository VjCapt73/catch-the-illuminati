# Catch the Illuminati

A local, ten-round timing duel designed for an event booth. Align a moving ring with a rotating triangle, earn points for precision and try to beat the previous player's score. A live running comparison and a local top-ten leaderboard give subsequent players a reason to compete.

## Play

1. Download and extract the release, then open `Catch_The_Illuminati_QA.html` in a modern browser (Chrome or Edge recommended).
2. Select **Start Game**. On a desktop, click the playfield or press Space when the centers align. On a touch device, tap the playfield. Release the input before the next round. The countdown is 3–2–1–GO.
3. Complete ten rounds. Review the result and your round-by-round comparison, optionally choose a preset message and select **Next Player**. Keep the same tab open for the previous player's challenge.
4. Open **Top 10** to view local completed-run scores. The first player sets the target.

No installation, internet access, server, account, package manager or payment is required to play the downloaded HTML. It contains the graphics, fonts and audio it needs. JavaScript must be enabled. Sound starts after user interaction.

## Gameplay

- Ten rounds with varying timing targets (2.5–4.5 seconds).
- Points reward accuracy. A timeout at ten seconds scores zero.
- Base scores of 990–994 trigger a brief eye cue. Base scores of 995–1000 trigger the full Watcher reveal and a ten-point bonus.
- Maximum possible score is 10,100 per completed run.
- Choose one of four optional preset messages or disable messages using the toolbar.

## Booth operation

- Use the audio toggle and music volume slider to adjust the sound.
- Select the spectator-window icon to open a read-only display for a second screen. The browser must allow the popup. Use the fullscreen control, or F on a desktop.
- Select **End run** (or Escape on a desktop) to pause and confirm cancellation. Browser-managed navigation warnings have platform limitations.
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
a5f433ced7bb2ba5a10712f20464b332a891520d574a1a15e10870f7c9bac15c
```

Verify the repository file manifest with `sha256sum -c SHA256SUMS` where available, or use an equivalent SHA-256 utility.

## Testing and limits

Previously recorded QA included simulated precision thresholds, ten-round scoring, handoffs, responsive viewport bounds and browser controls in Chromium. The two demonstration clips use scripted input to show the reward tiers. Real-world touchscreen latency, browser compatibility beyond the tested environment and continuous booth endurance remain dependent on the actual device. Test the target booth hardware before an event. No network services or player accounts are used.

See THIRD_PARTY_NOTICES.md for audio and font attribution.

On Windows PowerShell, verify the frozen HTML with:

```powershell
Get-FileHash .\Catch_The_Illuminati_QA.html -Algorithm SHA256
```
