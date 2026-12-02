# Owner to-do list

## Needed now

- [x] Answer the five plan questions (done 2026-12-02).
- [x] Approve the design (done 2026-12-02).
- [ ] Run the notebook once in Colab and tell me the speed (guide below, about 10 minutes, after you merge pull request #5).

## Status: app online

- [x] App is live at https://novelist.grey-izilein.workers.dev (checked 2026-12-02: welcome screen, one-tap link, service worker and security headers all work).
- [ ] Merge the new pull request (Ready for review, then Merge). It adds all the working screens. Cloudflare then updates the live app by itself in about two minutes.

## Guide: first real session (about 10 minutes, after you merge the pull request)

1. Open https://novelist.grey-izilein.workers.dev on your phone. The Start screen has everything on one page.
2. Swipe or tap **Next** through the four steps: pick what you are writing (Storyteller), pick **Gemma 3 4B**, and leave **Balanced**.
3. On the last step tap **Open Colab**. Colab opens with Gemma already chosen. If it asks, choose **Runtime**, then **Change runtime type**, then **T4 GPU**, then **Save**.
4. Tap **Runtime**, then **Run all**. Wait for **Connected** at the top (if it stays on Connecting for more than two minutes, Google may have no free GPU for you right now; try again in a while). The first time, cell 2 prints its progress for 2 to 5 minutes. Google Drive is only used if you tick USE_MY_GOOGLE_DRIVE in cell 1.
5. After about a minute tap **Open in Offline Writer** at the bottom. The app connects by itself and shows **Start writing**.
6. Tap **Start writing**, type a first line, tap **Add my text**, then **Continue**.
7. Tell me what you saw, the tok/s shown under your text, and how long the session lasts when idle.

## Needed before launch

- [ ] Domain name (optional, about 12 USD a year). Check offlinewriter.app, .com and .ng first.

## Needed for the Play Store

- [ ] Only if chosen: Play Console account, 12 testers for 14 days, signing key safekeeping.

## Later (optional)

- [ ] Colab Pro, a rented GPU, or cloud sync.
