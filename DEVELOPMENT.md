# Development approach and JetBrains contribution

## Problem and solution

An event booth needs an immediately understandable game with quick turns, clear scoring and an incentive for successive visitors to participate. The design uses a single timing input and ten rounds. A previous-player score and round-by-round gap make a shared local booth experience competitive without requiring matchmaking or accounts. The responsive display, read-only spectator window, optional handoff messages and local leaderboard support repeated use.

## Development history

The game began as a small Python/Tkinter timing prototype. During the prototype stage, the entrant used JetBrains PyCharm Community Edition 2022.3 to open and edit the Python project, selected the rings configuration, changed its target timing to 3.5 seconds and launched the revised prototype through PyCharm's integrated terminal. A recorded output corroborated the corrected launch and a completed ten-round run. The modified Python file itself was not independently archived and hashed.

The prototype concept was subsequently developed into a self-contained browser game with AI-assisted coding and testing. The final browser source retains the ten-round timing structure and a 3.5-second first-round target alongside other varied timings.

PyCharm's documented contribution was prototype-stage editing and local execution. There is no verified claim that the final HTML or JavaScript was edited in a JetBrains IDE, nor that JetBrains Junie, Air, Rider or GRID data was used. Whether the documented prototype-stage use meets the competition's threshold is for the organizer to determine.

## Technical design

- HTML, CSS and vanilla JavaScript implement the live game, Canvas graphics and responsive layout.
- Web Audio uses bundled recordings and procedural cues; browser storage retains the local leaderboard.
- Timing targets and scoring are deterministic. A separate read-only window mirrors the live display.
- A standard-library Python build script embeds authored source, existing PCM audio and licensed fonts into one offline HTML document.
- The original music composition was created with AI assistance as a procedural synthesis script and is included for source transparency. No external musical sample is used by that script.

## Competitive refinement

The booth experience emphasizes a fair shared timing course, per-round scoring, cumulative rivalry and spectator feedback. The spectator view copies the actual player canvases, including both Watcher reveals, without a second scoring clock or audio playback. No external esports branding or proprietary game assets were added.
