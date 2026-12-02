# Owner to-do list

## Needed now

- [x] Answer the five plan questions (done 2026-12-02).
- [x] Approve the design (done 2026-12-02).
- [ ] Run the notebook once in Colab and tell me the speed (guide below, about 10 minutes, after the app is online).

## Status: app online with Cloudflare

- [x] Pull request merged on GitHub (done).
- [x] A Worker named **novelist** exists in your Cloudflare account (done). My config now uses that exact name, because Cloudflare builds fail when the names differ.
- [ ] **Send me the address** that ends in **.workers.dev** (Cloudflare, Workers & Pages, novelist, Settings or Domains & Routes). I can see the Worker exists but my Cloudflare connection cannot read its address or its build log. If the build shows an error, tell me what it says.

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
