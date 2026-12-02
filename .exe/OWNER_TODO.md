# Owner to-do list

## Needed now

- [x] Answer the five plan questions (done 2026-12-02).
- [x] Approve the design (done 2026-12-02).
- [ ] **Put the app online with Cloudflare** (free, about 10 minutes). Guide below. I cannot do this for you: my Cloudflare connection can read your account but not create deployments.
- [ ] Run the notebook once in Colab and tell me the speed (guide below, about 10 minutes, after the app is online).

## Guide: put the app online with Cloudflare (about 10 minutes, free, no card)

1. Open dash.cloudflare.com/sign-up and make a free account with an email you control. Confirm the email.
2. On GitHub open your Novelist repository, then the pull request "Novelist: Phase 1 product plan and project tracker". Tap **Ready for review**, then **Merge pull request**, then **Confirm merge**. (This puts the app on the main branch.)
3. Back in Cloudflare open **Workers & Pages**, tap **Create application**, then choose **GitHub**. Allow Cloudflare to see your repositories if it asks.
4. Pick **greyizilein/Novelist**.
5. Check these settings: Project name **offline-writer** (it must match exactly), Branch **main**, Build command **npm run build**, Deploy command **npx wrangler deploy**.
6. Tap **Save and Deploy** and wait about two minutes.
7. When it finishes it shows an address ending in **.workers.dev**. Send me that address. Success looks like: opening it shows "Your models. Your words."

## Guide: test the notebook (about 10 minutes, after the app is online)

1. On your phone open this link: https://colab.research.google.com/github/greyizilein/Novelist/blob/main/notebook/Offline_Writer.ipynb (this link works after you have merged the pull request).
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
