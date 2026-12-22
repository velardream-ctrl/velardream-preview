# Manual release of the invitation pilot

Before merging, remove the Cloudflare Workers Builds automatic production trigger for apukaveri-test-card. Confirm no pending builds or other production triggers remain. A repository change cannot disable that external trigger. The former example config was removed intentionally to stop both remote migration and deployment commands that referenced it. Do not restore it or substitute another config in automation.

Release only a separately approved SHA. Use a clean checkout and a private output directory. From apukaveri run npm install --prefix compat, then node build-static.mjs --server --calls-rc. Run the call compatibility, ringing, server and browser tests. Keep migrations separate and manually reviewed. Preserve current production bindings, assets, access rules, secrets, runtime settings, cron and LiveUpdates. Confirm MODE=invitation-pilot and PILOT_HOST=apukaveri.com before activating a version. Use the following packaging instructions.

For production use the external binary module instead:

```sh
set -eu
test "$(wc -c < "$CHIME_FILE")" -eq 92492
test "$(sha256sum < "$CHIME_FILE" | cut -d' ' -f1)" = eda2403679b2a56ce2f3a54b7e374a38b420d47e4fc7eb66ea9f92c1fbe64e2a
compat/node_modules/.bin/esbuild server/production-chime-entry.mjs --bundle --format=esm --platform=neutral --external:cloudflare:* --external:./qa-apukaveri-chime.mp3 --outfile="$PRIVATE_BUILD/worker.mjs"
```

Upload worker.mjs as main_module (application/javascript+module) and the verified
CHIME_FILE as qa-apukaveri-chime.mp3 (application/octet-stream) in the same
Cloudflare multipart version upload. Preserve existing bindings and assets.
Keep both private files outside Git. Do not deploy this example directly.

After activation verify /, /admin, the release marker, full MP3 checksum, HEAD and bytes=0-1 (206). On failure restore the last verified version with its original bindings and module. Do not run migrations as part of rollback.
