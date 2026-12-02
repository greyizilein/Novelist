# Novelist: project tracker

**Current phase:** 1. Discovery and plan
**Status in one line:** Product Plan written and waiting for the owner's answers and approval.
**Next checkpoint:** Plan approval

## Links
- Repo: https://github.com/greyizilein/Novelist (branch claude/offline-model-performance-j05olc)
- Preview: not yet
- Live web app: not yet
- Play Store listing: not planned
- Dashboards: none yet

## Phases
| # | Phase | Status | Notes |
|---|-------|--------|-------|
| 1 | Discovery and plan | waiting for approval | docs/product-plan.md |
| 2 | Brand and design | not started | |
| 3 | Foundation | not started | |
| 4 | Build | not started | |
| 5 | Quality and hardening | not started | |
| 6 | Web launch | not started | |
| 7 | Android build | not started | optional |
| 8 | Play Store submission | not started | optional, policy risk |
| 9 | After launch | not started | |

## Milestones and features
| Feature | Status | Preview checked | Tests |
|---------|--------|-----------------|-------|
| One-tap connect | planned | | |
| Model auto-detect and formats | planned | | |
| Writing screen (stream, stop, regenerate, continue, edit) | planned | | |
| Prompt library | planned | | |
| Settings presets | planned | | |
| Chats on device, export and import | planned | | |
| Notebook page | planned | | |
| Installable web app | planned | | |

## Checkpoint approvals
| Checkpoint | Date | What was approved | Notes |
|------------|------|-------------------|-------|
| 1. Plan | | | |
| 2. Design | | | |
| 3. Web app | | | |
| 4. Release | | | |

## Access inventory (no passwords)
| Service | Owner login email | Plan | Renewal date |
|---------|-------------------|------|--------------|
| GitHub | owner's account | Free | none |
| Google Drive and Colab | owner's account | Free | none |

## Waiting on the owner
- See OWNER_TODO.md

## Running costs
| Service | What it does | Free limit | Cost at launch | At 1,000 users | At 10,000 users |
|---------|--------------|-----------|----------------|----------------|-----------------|
| Static hosting | Serves the app | Personal use | 0 | n/a | n/a |
| Colab free T4 | Runs the models | Limited hours | 0 | n/a | n/a |
| Domain (optional) | Web address | none | about 12 USD a year | n/a | n/a |
| Colab Pro (optional) | More GPU time | none | about 10 USD a month | n/a | n/a |

## Known issues
- Colab free-tier rules may end tunnelled sessions (see plan, section 9).
- KoboldCpp CORS and streaming behaviour not yet confirmed by test.
