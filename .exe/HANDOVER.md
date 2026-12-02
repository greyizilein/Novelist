# Handover note

**Last session:** 2026-12-02
**Where work stopped:** Phase 3 finished except hosting. Next is Phase 4 (build the writing screen, drafts, prompts, settings, notebook page).
**Half-done work (branch and state):** none. Everything is committed on claude/offline-model-performance-j05olc (draft PR #1).
**What exists:** React + TypeScript + Vite PWA, design tokens from the approved preview, welcome and session screens working end to end against the mock KoboldCpp, KoboldCpp client (verified against real KoboldCpp 1.125.1), prompt formats, model profiles, Dexie database with export and import, mock server, notebook generator, CI, Dependabot, wrangler.jsonc and public/_headers (Cloudflare Workers Static Assets).
**Exact next steps:**

1. Phase 4 in this order: drafts list and storage, writing screen (stream, Stop, Regenerate, Continue, Edit, Copy), prompt library, settings and presets, notebook page (match the new model list: Gemma from Drive, three downloaded, other link), export and import UI, offline and session-ended states in the writing screen.
2. When the owner sends the workers.dev address, run `APP_URL=<address> node scripts/make-notebook.mjs` and commit.
3. Update docs/design/preview.html notebook tab to the new model list (Gemma from Drive; Lumimaid, Stheno, Dolphin download; other link) and republish the artifact.
   **Watch out for:** Hosting is Cloudflare (owner chose it) and the Worker "novelist" already exists; my connector cannot read its address or build log, so ask the owner for the .workers.dev address; Dolphin is ChatML; trycloudflare cannot be reached from the build sandbox so tunnel streaming is unverified; tunnel creation occasionally fails (the notebook says to run cell 2 again); Playwright needs PW_CHROMIUM_PATH=/opt/pw-browsers/chromium in this environment.
   **Owner tasks pending:** see OWNER_TODO.md
