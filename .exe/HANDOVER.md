# Handover note

**Last session:** 2026-12-04
**Where work stopped:** The app is now a normal chat with a gear for Settings. Waiting for the owner to try it on a real session and judge the output quality.
**What exists:** Chat (home): bubbles, streaming, Send or Stop, Copy, Regenerate, Continue (carries on a cut-off reply), chats menu, new chat, per-chat prompt switch. Setup: four swipeable steps (first time, or Settings, Change model). Settings (gear): connection, prompts (Storyteller, Humaniser, Assistant, your own), model settings and presets, theme, export/import/delete, and a viewer for the exact last request. Five preset notebooks. 66 unit and 72 browser tests pass.
**Quality changes:** real chat templates with the full conversation (oldest dropped when too long), longer replies (500/700/900), rewritten built-in prompts. If output is still poor, ask the owner for the model, the prompt used and a screenshot of Settings, Advanced, last request: that shows exactly what the model received. Gemma 3 4B is the smallest model and will write weakest; Lumimaid or Stheno 8B are the likelier good ones for stories.
**Session stopping:** Owner reported Colab stopped after leaving the app for about a minute. Cause unconfirmed (Google does not publish tab-sleep behaviour). App now re-checks on return, retries every 10 s after a stop and has Try again; setup and notebook say to keep the Colab tab awake. Ask the owner what the Colab tab said (Runtime disconnected? Reconnecting?) and whether the app said Session ended. If it is always the Colab tab sleeping, options are a second device for Colab, Colab's paid tiers (unverified), or a rented GPU.
**Added 2026-12-04:** (1) PC layout: sidebar, wide column, shortcuts, export chat, two-column Settings. (2) Humaniser: new prompt, Creative default, Your writing sample (Settings), and a Style check under replies with Clean up now and Fix with the model. Ask the owner which AI detector they use and for one before/after sample: only then can the prompt and settings be tuned against real results. Be honest that no tool guarantees a detector result.
**Exact next steps:**

1. Owner tests a real session with Lumimaid or Stheno and reports speed, idle time and output quality.
2. Tune the built-in prompts and sampler defaults from real outputs; then the Tune lab (upload samples, run automatic tests).
3. Phase 5: accessibility pass, Lighthouse, security review, session clock and idle warning, update docs/design/preview.html.
   **Watch out for:** streaming through the real tunnel works (owner confirmed a session runs); Colab may sit on Connecting if no free GPU; Dolphin is ChatML; Playwright needs PW_CHROMIUM_PATH=/opt/pw-browsers/chromium here; GitHub Actions sometimes does not start for a pull request, and the Cloudflare preview-branch build can fail instantly while main builds succeed.
   **Owner tasks pending:** see OWNER_TODO.md
