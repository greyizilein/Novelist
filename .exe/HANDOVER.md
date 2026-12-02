# Handover note

**Last session:** 2026-12-02
**Where work stopped:** Phase 4 features are built and tested with the fake model server. Next: the owner merges the PR and runs one real Colab session; then Phase 5 (quality, accessibility checks, speed, security review) and fixes from the owner's real-world test.
**Half-done work:** none. All on claude/offline-model-performance-j05olc.
**What exists:** every v1 screen works: Session (Open in Colab button, paste link, one-tap link, remember, ended state), Drafts, Writing (stream, Stop, Regenerate, Continue/Rewrite, Add my text, Edit, Copy, delete, prompt sheet, settings sheet, autosave on device), Prompts, Settings (per-model presets and sliders, theme, export, import, delete), Notebook page (Open in Colab, download notebook filled in). 63 unit and 54 browser tests pass.
**Exact next steps:**

1. Owner merges the PR, then runs the notebook in Colab; collect speed, idle time and anything that breaks.
2. Phase 5: accessibility pass (axe), Lighthouse on a phone profile, security review, offline behaviour, session clock and idle warning (roadmap item), update docs/design/preview.html and republish.
3. Decide with the owner what the app writes (stories or humanising) and tune the built-in prompts; then the Tune lab.
   **Watch out for:** streaming through the real tunnel and the Drive step are still unverified; trycloudflare is unreachable from the build sandbox; Dolphin is ChatML; the Cloudflare Worker is named "novelist" and deploys from main; Playwright needs PW_CHROMIUM_PATH=/opt/pw-browsers/chromium here; Dependabot PR #4 (TypeScript 7) is unmerged on purpose.
   **Owner tasks pending:** see OWNER_TODO.md
