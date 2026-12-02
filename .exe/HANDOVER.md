# Handover note

**Last session:** 2026-12-02
**Where work stopped:** Phase 2 complete and waiting at Checkpoint 2 (design approval). Brand kit, design system, content guide and a clickable preview are written.
**Half-done work (branch and state):** none. All committed on claude/offline-model-performance-j05olc, draft PR #1.
**Exact next steps:**

1. Get the owner's feedback on the preview and approval (or changes). Republish docs/design/preview.html to the same artifact URL after edits.
2. Phase 3: scaffold React + TypeScript + Vite + Tailwind PWA, theme from docs/design-system.md, messages file from docs/content-guide.md, mock KoboldCpp server for tests, CI, static preview hosting.
3. Rebuild the notebook (fixed download URL koboldcpp-linux-x64, local copy of the model, Hugging Face option, "Open in Offline Writer" link) and give the owner click-by-click steps to test it.
   **Watch out for:** Colab free-tier rules; Dolphin uses ChatML (earlier chat said Llama 3 in error); KoboldCpp CORS and streaming unverified; name clash risk; the owner uses British spelling.
   **Owner tasks pending:** see OWNER_TODO.md
