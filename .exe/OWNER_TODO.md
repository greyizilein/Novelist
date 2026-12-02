# Owner to-do list

## Needed now

- [x] Answer the five plan questions (done 2026-12-02).
- [x] Approve the design (done 2026-12-02).
- [ ] Run the notebook once in Colab and tell me the speed (guide below, about 10 minutes, after you merge pull request #5).

## Status: app online

- [x] App is live at https://novelist.grey-izilein.workers.dev (checked 2026-12-02: welcome screen, one-tap link, service worker and security headers all work).
- [ ] Merge the new pull request (Ready for review, then Merge). It adds all the working screens. Cloudflare then updates the live app by itself in about two minutes.

## Guide: try the new chat (about 5 minutes once your Colab session is running)

1. Open https://novelist.grey-izilein.workers.dev. If you are connected you land in the chat. If not, tap **Set up my model** and follow the four steps.
2. For stories pick **Lumimaid 8B** or **Stheno 8B** (Gemma 4B is the smallest and writes the weakest).
3. Type an idea and tap the arrow. Use **Continue** if a reply stops mid-thought, and **Regenerate** for a different take.
4. If the writing is still poor, tap the gear, then **Advanced**, then **Show the last request sent to the model**, and send me a screenshot. It shows exactly what the model received.

## Needed before launch

- [ ] Domain name (optional, about 12 USD a year). Check offlinewriter.app, .com and .ng first.

## Needed for the Play Store

- [ ] Only if chosen: Play Console account, 12 testers for 14 days, signing key safekeeping.

## Later (optional)

- [ ] Colab Pro, a rented GPU, or cloud sync.
