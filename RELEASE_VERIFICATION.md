# Catch the Illuminati — final production verification
2026-12-29. Release candidate; independent review and launch authorization remain separate.

## Baseline and scope
Recovered Competitive Refinement archive SHA-256: `dd46380b8ce0e5a0f4dcd2eac03ad00e8b68344e4e51ba124cf6b536672ff643`. Both original manifests and ZIP integrity verified before modification. Baseline retained separately.
Only changes to runtime: single bottom-right Pause (Esc) control, Resume / End Run confirmation, and production-only HTTPS reporting without test-mode markings or identifier overrides. The existing receiver endpoint, schema and privacy notice/toggle are retained. No changes to game difficulty, scoring, audio, spectator implementation, handoffs, messages, leaderboard or theme. The prior HTML filename is retained to preserve the existing launch URL.
The three approved PCM recordings, all fonts and their licenses, original scenery, score source, build script, license and third-party notices, documented IDE contribution and receiver were compared byte-for-byte with the baseline (18 files unchanged).

## Acceptance results
| Requirement | Status | Evidence |
| --- | --- | --- |
| Pause control, duplicate caption removed | PASS (source/state) | One labelled bottom-right button, hidden outside active run; Escape invokes same panel when delivered by the browser. |
| Resume and End Run | PASS (state) | Actual registered button/keyboard handlers invoked in simulated DOM; pause freezes countdown, play, reveal; resumed timestamps exclude elapsed pause. Paused input cannot score; confirmed End Run returns to menu without erasing completed leaderboard. |
| Scoring and handoffs | PASS (state) | Original course and scoring untouched; tested 989/994/995/1000 behavior, bonus, timeout, 10,100 maximum, round vs cumulative scores, tie, 10-round completion, message, result lock and next player. |
| Spectator | PASS (state/pixel) | Genuine Canvas pixel equality for moving shapes, brief eye and full reveal; original spectator source unchanged. |
| HTTPS production telemetry | PASS (code/client/TLS) | Only HTTPS page origin enables reporting; random UUIDv4, normal in-tab ordinal, no test-only markings. Unchanged receiver and validation; 22 authenticated loopback TLS assertions, emulated browser APIs. No production packets generated during verification. |
| Physical mobile HTTPS delivery | PASS (owner-reported prior build) | Owner reported 4/4 runs, 40/40 rounds, exact score reconciliation and zero duplicate exports. Underlying device records not independently reopened for this package. |
| Telemetry opt-out | PASS (client/TLS) | Toggles update both notices, cancel unsent data, mid-run re-enable does not reconstruct canceled run, file/http/content disabled; already-sent requests cannot be recalled. |
| Visual/audio preservation | PASS (source integrity) | Original media and scenery byte-identical; CSS change scoped to pause control. |
| New-build physical desktop/mobile rendering, input latency and endurance | UNVERIFIED | No available Chromium executable in final worker environment. Browser regression harness updated but not executed; prior rendering and device evidence is not a substitute for a new browser run. |
| Production receiver delivery | UNVERIFIED on this new build | Prior physical evidence and loopback transport support the change; actual launch receipts depend on the deployed service and browser. No live endpoint call in this package mission. |
| Licenses and source | PASS (package integrity) | Existing MIT proposal and separate CC BY/CC0/OFL notices preserved. See THIRD_PARTY_NOTICES.md; the competition's originality and qualifying tool-use decisions remain with organizer. |

## Executed checks
* 72 state-machine and real Canvas pixel-copy assertions passed with simulated DOM and clock.
* Client/receiver compatibility and HTTPS-only reporting suite passed; 13 receiver validation assertions passed.
* 22 private loopback TLS transport and validator assertions passed with emulated mobile/browser APIs.
* Browser harness parsed successfully; JavaScript syntax checks passed.
* Two builds returned the same SHA-256: `b297ec81e2b80752bffa823362ec2177b7a22bcf15c1172e1f23daf22c9390fa`.
* Final manifest and ZIP extraction integrity verified. No private test build, certificates, credentials, internal planning records or research methodology included.

## Known limitations and launch
Browser-managed fullscreen may consume Escape; the on-screen Pause button is available. Existing audio can finish while its visual reveal is paused. Browser visibility, popup focus, local storage and older-device behavior depend on the actual browser. The telemetry receiver is bounded; external network conditions, quotas and untrusted reports are not controlled by the game. The game remains functional offline and requires no payment or external dependencies to play.

Open Catch_The_Illuminati_QA.html directly for offline play. Serve the same frozen file over the existing authorized HTTPS origin at launch to enable optional gameplay reporting. Verify integrity with SHA256SUMS. No additional spending, public deployment or competition submission was performed. Independent review before launch; no further development is proposed.
