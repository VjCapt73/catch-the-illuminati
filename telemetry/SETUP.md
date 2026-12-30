# Gameplay telemetry — production
The canonical receiver is Code.gs (reviewed and deployed, version 1). Earlier live receiver checks confirmed validation, deduplication and repeat-export behavior. Spreadsheet sharing is owner-only. The existing deployment URL is retained in the client; no new service, permissions or deployment is required for this package.

The receiver buffers records in ScriptProperties up to 500 runs or 400000 modeled storage characters. The operator runs exportTelemetryToSheet manually from the bound Apps Script editor; records remain buffered. Public POST only, no public read. Forgery, missing requests, quota exhaustion and browser latency remain limitations. Stop at the pilot's planned 10–50 players and review retention; no unique-player identification is available.

Production reports only from HTTPS. A visible default-enabled notice and off toggle are available before starting and at handoff. No names, messages, location or persistent player identifiers are intentionally stored. Network services may process connection metadata. The client uses randomUUID or a cryptographically secure UUIDv4 fallback. Run ordinals are local to the tab. The reporting schema and receiver are unchanged.

The client retries a rejected keepalive request once, while foreground and online, with the same ID. Deferred retry data is held only in memory (maximum four pending packets). Opt-out clears queued data and the current run before export; already-sent requests cannot be recalled. An opaque response does not establish receiver acceptance. The downloaded HTML does not report, including Android content/file openings.

The owner reported physical mobile HTTPS verification of four complete runs, all 40 rounds, exactly reconciled scores and zero duplicate exports using the prior test-marked build. Test traffic from earlier stages must remain excluded from research. The production client removes test-only mode, markings and ordinal overrides. This change has been checked in the local regression harness, not by sending real production data.

## Reproduction
From the repository root:
```sh
python build.py
node telemetry/test_client.js
node telemetry/validate.js
node telemetry/test_refinement.js
```
The state/pixel test uses @napi-rs/canvas and a simulated DOM and clock. The TLS and browser tests target private loopback only, never the deployed receiver. If already available, use OpenSSL to create a local test key and certificate outside the repository:
```sh
openssl req -x509 -nodes -newkey rsa:2048 -sha256 -days 1 -keyout /tmp/game-key.pem -out /tmp/game-cert.pem -subj '/CN=127.0.0.1' -addext 'subjectAltName=IP:127.0.0.1'
node telemetry/test_https.js /tmp/game-key.pem /tmp/game-cert.pem
python telemetry/test_browser.py /tmp/game-cert.pem /tmp/game-key.pem /path/to/chromium
```
The TLS test uses authenticated loopback transport with an emulated browser. The actual browser test requires Playwright and a working Chromium; it was not rerun in the final packaging environment because the browser executable was unavailable. See RELEASE_VERIFICATION.md.
