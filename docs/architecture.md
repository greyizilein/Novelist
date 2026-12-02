# Architecture

## In plain words

Offline Writer is a website that runs entirely in your browser. There is no server of ours and no database. It talks directly to a KoboldCpp program that you start in Google Colab. Colab gives that program a public address (a Cloudflare "tunnel" link). The notebook prints that address as a link that opens this app already connected.

```
 phone or laptop browser                 Google Colab (free T4 GPU)
 ┌──────────────────────┐   https link   ┌───────────────────────────┐
 │ Offline Writer (PWA) │ ─────────────▶ │ KoboldCpp + your model    │
 │ drafts in IndexedDB  │ ◀───────────── │ via trycloudflare.com     │
 └──────────────────────┘  streamed text └───────────────────────────┘
```

## Parts

| Part                                      | Where | Job                                                                         |
| ----------------------------------------- | ----- | --------------------------------------------------------------------------- |
| `src/lib/kobold.ts`                       | app   | Connect check, speed, and streamed generation over KoboldCpp's native API   |
| `src/lib/sse.ts`                          | app   | Reads the streamed messages                                                 |
| `src/lib/formats.ts`                      | app   | Builds prompts in Llama 3, Gemma and ChatML formats                         |
| `src/lib/profiles.ts`                     | app   | Recognises the loaded model, picks its format, holds sampler presets        |
| `src/lib/link.ts`                         | app   | Cleans pasted links, builds and reads the "Open in Offline Writer" link     |
| `src/lib/db.ts`                           | app   | Drafts and prompts in the browser (Dexie over IndexedDB), export and import |
| `src/state/session.tsx`                   | app   | Connection state, remembers the last session, notices when it ends          |
| `notebook/` + `scripts/make-notebook.mjs` | Colab | Starts KoboldCpp and prints the connect link                                |
| `mock-kobold/`                            | tests | A stand-in for KoboldCpp                                                    |

## What was verified against the real KoboldCpp (v1.125.1, 2 December 2026, CPU build, 135M test model)

- Cross-site requests are allowed (the server echoes the page's origin and allows all headers).
- `/api/v1/model`, `/api/extra/version`, `/api/extra/true_max_context_length`, `/api/extra/perf` answer as the client expects.
- `/api/extra/generate/stream` streams `event: message` / `data: {"token":..., "finish_reason":...}`.
- `--remotetunnel` prints `Your remote tunnel is ready, please connect to https://<words>.trycloudflare.com`.
- The client tests in `tests/unit/kobold.real.test.ts` pass against it.

## Not yet verified

- Streaming through the public tunnel, and on the T4 GPU build. (The build sandbox cannot reach trycloudflare.com. The first run in Colab confirms it.)
- The Google Drive path in the notebook (Colab only).

## Hosting

Cloudflare Workers Static Assets: `wrangler.jsonc` serves `dist/` and `public/_headers` sets the security headers and a Content Security Policy (own files, Google Fonts, and https or this-device connections for the session link). The Worker is named `novelist` (it must match the name in the Cloudflare dashboard). Deploys come from Cloudflare Workers Builds on every push to main (build `npm run build`, deploy `npx wrangler deploy`). Tested locally with `npm run host`.

## Data and privacy

Drafts and prompts are stored in the browser on the device. Text is sent only to the session link the user gives the app. There are no analytics, no accounts and no third-party scripts other than Google Fonts. The session link is stored in the browser so the app can reconnect.

## Security notes

- The session link is the only credential: anyone who has it can use that session. It is not shown in the address bar after connecting.
- Plain http links are accepted only for this device.
- Imports are validated with a schema before anything is written.
- Build-time dependencies carry 4 moderate advisories (glob and minimatch inside the service worker build tool) and the deploy tool brings a high one in `ws` (local dev server only). They are not shipped to users and need attacker-chosen patterns at build time, so they are accepted for now and tracked in `.exe/PROJECT.md`.
