# Offline Writer: project tracker (repo: Novelist)

**Current phase:** 3. Foundation (finishing), then 4. Build
**Status in one line:** Project, connection layer, tests, CI and notebook done. Waiting for the owner to put the app online on Cloudflare and run one Colab test.
**Next checkpoint:** Web app approval (after Phase 4 and 5)

## Links

- Repo: https://github.com/greyizilein/Novelist (branch claude/offline-model-performance-j05olc)
- Preview: https://claude.ai/artifact/X9EqWVwGK3PYYQfTijJDSg (private; source docs/design/preview.html)
- Live web app: not yet
- Play Store listing: not planned
- Dashboards: none yet

## Phases

| #   | Phase                 | Status               | Notes                                                                                 |
| --- | --------------------- | -------------------- | ------------------------------------------------------------------------------------- |
| 1   | Discovery and plan    | done                 | docs/product-plan.md                                                                  |
| 2   | Brand and design      | waiting for approval | docs/brand.md, docs/design-system.md, docs/content-guide.md, docs/design/preview.html |
| 3   | Foundation            | not started          |                                                                                       |
| 4   | Build                 | not started          |                                                                                       |
| 5   | Quality and hardening | not started          |                                                                                       |
| 6   | Web launch            | not started          |                                                                                       |
| 7   | Android build         | not started          | optional                                                                              |
| 8   | Play Store submission | not started          | optional, policy risk                                                                 |
| 9   | After launch          | not started          |                                                                                       |

## Milestones and features

| Feature                                                   | Status  | Preview checked | Tests |
| --------------------------------------------------------- | ------- | --------------- | ----- |
| One-tap connect                                           | planned |                 |       |
| Model auto-detect and formats                             | planned |                 |       |
| Writing screen (stream, stop, regenerate, continue, edit) | planned |                 |       |
| Prompt library                                            | planned |                 |       |
| Settings presets                                          | planned |                 |       |
| Chats on device, export and import                        | planned |                 |       |
| Notebook page                                             | planned |                 |       |
| Installable web app                                       | planned |                 |       |

## Checkpoint approvals

| Checkpoint | Date       | What was approved                          | Notes                               |
| ---------- | ---------- | ------------------------------------------ | ----------------------------------- |
| 1. Plan    | 2026-12-02 | Plan with owner answers 1B, 2B, 3A, 4A, 5A | Approved by answering the questions |
| 2. Design  |            |                                            |                                     |
| 3. Web app |            |                                            |                                     |
| 4. Release |            |                                            |                                     |

## Access inventory (no passwords)

| Service                | Owner login email | Plan | Renewal date |
| ---------------------- | ----------------- | ---- | ------------ |
| GitHub                 | owner's account   | Free | none         |
| Google Drive and Colab | owner's account   | Free | none         |

## Waiting on the owner

- See OWNER_TODO.md

## Running costs

| Service                          | What it does    | Free limit                         | Cost at launch       | At 1,000 users | At 10,000 users |
| -------------------------------- | --------------- | ---------------------------------- | -------------------- | -------------- | --------------- |
| Cloudflare Workers Static Assets | Serves the app  | Static requests free and unlimited | 0                    | 0              | 0               |
| Colab free T4                    | Runs the models | Limited hours                      | 0                    | n/a            | n/a             |
| Domain (optional)                | Web address     | none                               | about 12 USD a year  | n/a            | n/a             |
| Colab Pro (optional)             | More GPU time   | none                               | about 10 USD a month | n/a            | n/a             |

## Known issues

- Colab free-tier rules may end tunnelled sessions (see plan, section 9).
- Streaming through the public tunnel and on the T4 GPU is not yet confirmed (build sandbox cannot reach trycloudflare.com). Local KoboldCpp 1.125.1: CORS, streaming, model name, speed and tunnel line confirmed.
- 4 moderate npm advisories in the service worker build tool (glob, minimatch). Build-time only, accepted.
- Hosting is set up for Cloudflare but the owner must create the Workers Builds connection (my tools cannot deploy).
- wrangler (dev tool) carries a high advisory in ws; local dev server only, accepted.
- App name "Offline Writer" is similar to existing store apps; domain availability unconfirmed.
