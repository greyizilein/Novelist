# Developer guide

## Setup

Node.js 22+. `npm install`, then `npm run dev`. `npm run mock` starts a fake KoboldCpp on port 5099.

## Layout

```
src/            app code (components, pages, state, lib)
src/messages.ts every user-facing string
src/styles/     design tokens and component styles (from docs/design/preview.html)
tests/unit/     Vitest
tests/e2e/      Playwright (phone and desktop projects)
mock-kobold/    fake KoboldCpp
notebook/       generated Colab notebook
scripts/        icons and notebook generators
docs/           plan, design, architecture
.exe/           project memory (tracker, decisions, handover)
```

## Conventions

- TypeScript strict. No hard-coded strings in components. British spelling. No em dashes.
- Every screen handles loading, empty, error, success, offline and session-ended states.
- Run `npm run lint && npm run typecheck && npm test` before committing. End-to-end tests run in CI.
- Work on a branch, open a pull request, merge when checks pass.

## Updating the notebook

Edit `scripts/make-notebook.mjs`, run `node scripts/make-notebook.mjs`, and re-test the cell logic. The Colab-only parts (Drive, GPU) need a real Colab run.

## When something breaks

- Session will not connect: open the link in a browser tab. A KoboldCpp page should load. If not, the notebook is not running.
- Text does not stream: check the browser console for blocked requests (mixed content means the link is plain http on an https page).
