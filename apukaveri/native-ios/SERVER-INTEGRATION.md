# iOS / server integration (QA only)

The shared signaling API still creates and authorizes web and iOS calls. On a successful call insert it can privately dispatch a VoIP push to the callee; no new public calling endpoint is exposed.

- Only the existing isolated call sandbox hostname can enable this code; it is off without a dedicated key and private relay binding.
- `POST /api/calls/native/register` with `{ "token":"<lowercase hexadecimal PushKit token>" }` associates the token with the current pilot login session. Send `POST /api/calls/native/revoke` with `{}` before logout. Neither route accepts a destination user.
- Launch acceptance and ending use existing `/api/calls/current`, `/api/calls/accept` and `/api/calls/end` with the same UUID. The host app must protect the session token and restore it before processing calls; the native media bridge is not yet implemented.
- Apply `migrations/native-voip-devices.qa.sql` only to a standalone synthetic QA database. Keep `NATIVE_VOIP_ENABLED` off elsewhere. Generate a dedicated encryption key; never put it in Git, an app bundle or a message.
- The private relay boundary accepts `POST https://voip-relay.internal/send` through the `NATIVE_VOIP_RELAY` service binding, with the envelope built by the Worker. Connect it to a private relay host running `relay/apns.mjs`, which uses an actual HTTP/2 Node connection to sandbox APNs. That host/bridge is not provisioned: it must authenticate the Worker, translate the relay HTTP status, avoid logging tokens/credentials, and hold the Apple signing key. Do not expose a public send endpoint.
- Development-signed device build only. A TestFlight build uses production APNs; it is out of this isolated relay's scope. Nothing is deployed from this branch.
- Local tests: `node --test native-ios/relay/native-call-push.test.mjs` from `apukaveri/` (modern Node with `node:sqlite`). Uses in-memory SQLite and a loopback HTTP/2 peer; it does not send anything to Apple.
