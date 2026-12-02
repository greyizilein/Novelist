# Owner to-do list

## Needed now

- [x] Answer the five plan questions (done 2026-12-02).
- [x] Approve the design (done 2026-12-02).
- [ ] **Put the app online with Vercel** (free, about 10 minutes). Guide below. I could not do this for you: my Vercel connection is refused permission to create projects.
- [ ] Run the notebook once in Colab and tell me the speed (guide below, about 10 minutes, after the app is online).

## Guide: put the app online (about 10 minutes)

1. On GitHub open your Novelist repository, then open the pull request called "Novelist: Phase 1 product plan and project tracker".
2. Tap **Ready for review**, then **Merge pull request**, then **Confirm merge**. (This puts the app on the main branch. It stays free and private.)
3. Open vercel.com and sign in with GitHub. Tap **Add New**, then **Project**.
4. Next to greyizilein/Novelist tap **Import**.
5. Leave every setting as it is (it should say Framework: Vite). Tap **Deploy**.
6. Wait about a minute for the confetti. Tap **Continue to Dashboard**, then copy the address under Domains (it ends in .vercel.app).
7. Send me that address. I will put it into the notebook so the "Open in Offline Writer" link opens your app. Success looks like: the address opens a screen that says "Your models. Your words."

## Guide: test the notebook (about 10 minutes, after the app is online)

1. On your phone open this link: https://colab.research.google.com/github/greyizilein/Novelist/blob/main/notebook/Offline_Writer.ipynb (use the main branch link after step 2 above).
2. Tap **Runtime**, then **Change runtime type**, then choose **T4 GPU**, then **Save**.
3. In cell 1 leave **Gemma 3 4B** selected (it loads from your Drive) or pick another model, then tap **Runtime**, then **Run all**. Allow Google Drive if it asks.
4. Wait about a minute. At the bottom tap **Open in Offline Writer**.
5. Tell me what the Session screen says, and how many tok/s it shows after the first reply.

## Needed before launch

- [ ] Domain name (optional, about 12 USD a year). Check offlinewriter.app, .com and .ng first.

## Needed for the Play Store

- [ ] Only if chosen: Play Console account, 12 testers for 14 days, signing key safekeeping.

## Later (optional)

- [ ] Colab Pro, a rented GPU, or cloud sync.
