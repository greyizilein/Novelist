# Working rules for this repository

Read this file and everything in .exe/ before doing any work. (CLAUDE.md in this repo points to this file.)

## Product

- What the app is: Offline Writer (repo name: Novelist), a phone-first writing app that connects to the owner's own GGUF models running on KoboldCpp in Google Colab.
- Product plan: docs/product-plan.md
- Design system: docs/design-system.md and docs/brand.md; clickable reference docs/design/preview.html
- Content guide: docs/content-guide.md (British spelling, no em dashes)

## Stack

- React, TypeScript (strict), Vite, Tailwind CSS, accessible headless components
- No server and no database: chats live in the browser (IndexedDB)
- PWA with a service worker (installable, offline shell)
- Hosting: Cloudflare Workers Static Assets (wrangler.jsonc, public/_headers)
- Backend target: KoboldCpp over its public Cloudflare tunnel link (native streaming API; OpenAI-compatible API as fallback)
- Android route: install the PWA from the browser; Trusted Web Activity later if wanted (see .exe/DECISIONS.md)

## Commands

- Install, run, lint, test, build: to be filled in at Phase 3

## Rules

- Never commit secrets; environment variables are listed in .env.example.
- All user-facing text lives in one messages file; follow docs/content-guide.md. Plain, warm words, no em dashes.
- Every screen handles loading, empty, error, success, offline and "session ended" states.
- Work on a branch; open a pull request; checks must pass before merging; main stays deployable.
- Run lint, type check and tests before every commit.
- Never say something works without running it. The real Colab and KoboldCpp can only be confirmed by the owner; use a mock server for automated tests and say so.
- At the end of each session: update .exe/PROJECT.md and rewrite .exe/HANDOVER.md.
