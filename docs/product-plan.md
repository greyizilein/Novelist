# Offline Writer: Product Plan (Checkpoint 1)

Status: approved with the owner's answers on 2026-12-02 (see below).

## Owner's answers (recorded 2 December 2026)

1. **Who is it for:** the owner and a few friends, free. (Changes from "just me": see "What this changes".)
2. **Name:** Offline Writer.
3. **Saving work:** on the device only, with export.
4. **Android:** installable from the browser now; Play Store decided later.
5. **Look:** dark, calm, writer-first (light mode also provided).

**What answer 1B changes.** Friends will not have your models in your Drive, and each person needs their own Google account and Colab session. So the notebook page offers two model sources: your Drive, or a link to a .gguf file on Hugging Face that Colab downloads (this is the "model backup" you asked for, in its simplest form). There are still no accounts, no payments and no shared data, so nothing about hosting cost or legal exposure grows. A first-run guide has to make sense to someone who has never seen Colab. Each friend's drafts stay on their own device.

## 1. The idea in one line

Offline Writer is a writing app for your phone and laptop that connects to your own AI models running on a free cloud GPU, so you get fast, uncensored writing without ever touching the technical setup.

**Value proposition (for the app's first screen):** "Your own AI writing room. Open it, pick a model, write."

## 2. Who it is for, and the problem

**User:** you (first), working mainly from an Android phone and sometimes a laptop. You write stories and want to rewrite text so it sounds human. You downloaded four offline models (Dolphin 8B, Gemma 3 4B, Stheno 8B, Lumimaid 8B).

**The problem in your words:** the models are too slow on the phone and on the laptop. The fix (running them on Google Colab's free GPU through KoboldCpp) works, but it means copying links, picking a chat format in a settings page, and pasting prompts by hand every session.

**How it is solved today:** KoboldCpp's built-in web page plus a Colab notebook from Gemini. It works, but every session repeats the same manual steps.

## 3. What others do, and the gap

| Tool                                             | Good at                                          | Weak for you                                                                                 |
| ------------------------------------------------ | ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| KoboldAI Lite (built into KoboldCpp)             | Story mode, memory, world info, no extra install | Plain look, awkward on a phone, you still copy the link and pick the format by hand          |
| SillyTavern                                      | Huge feature set, many backends, runs on Android | Heavy, needs its own server to install and maintain, built for roleplay chat, a lot of setup |
| Agnaistic and similar                            | Strong memory and characters                     | Mainly cloud chat; little info on phone fit; not built around your Colab flow                |
| Colab notebook + browser tab (what you have now) | Free and fast                                    | Manual every time                                                                            |

**The gap:** nobody offers a clean, phone-first writing app where the Colab session is one tap, the model's chat format is set automatically, and your prompts and settings are already there.

## 4. What the first version includes, and what comes later

**First version (the smallest set that delivers the job):**

1. **One-tap connect.** The Colab notebook ends by showing an "Open in Offline Writer" link. Tap it and the app connects. No copying of links. A clear "not connected" screen shows the three steps to start a session.
2. **Model auto-detect.** The app asks the server which model is loaded and applies that model's chat format and best settings automatically (Llama 3, Gemma, ChatML).
3. **Writing screen.** Streaming text as it is written, Stop, Regenerate, Continue, and edit any part of the text.
4. **Prompt library.** Saved system prompts (Storyteller, Humaniser, and your own), one tap to switch.
5. **Settings presets.** Temperature, Min-P, DRY and other sliders saved per model, with sensible defaults.
6. **Chats saved on your device.** Export and import as JSON, plain text and Markdown. Nothing leaves your phone except the text sent to your own Colab session.
7. **Notebook page.** A page in the app that gives you the one-cell Colab notebook (tested), with the model dropdown for your Drive files.
8. **Installable web app.** Add to home screen, opens like an app, loads fast on a cheap phone and a weak network.

**Next (1 to 3 months after):**

- **Tune lab:** upload JSON or text samples, run automatic tests against the connected model, and keep the best prompt and settings. Held until you decide what the app writes (stories, humanising or both).
- **Model library:** a list of models with a "download from Hugging Face into Colab" option as a backup for models not on your Drive.
- **Sign-in and cloud sync** of chats and prompts across devices.
- **Session clock and warnings:** a "connected for" timer, a heads-up when a free session is likely to end, and a reminder to stop the Colab runtime so the free GPU hours are not wasted. (From your Gemini notes on free-tier limits.)
- **Backup GPU (Kaggle):** a second notebook for Kaggle, in case Colab pauses your free GPU. Gemini says Kaggle gives about 30 GPU hours a week. My search found the same figure in several places but not in Kaggle's own documents, and sources disagree on session length (9 or 12 hours). I could not confirm that notebooks there allow the tunnel link or what verification they need. This needs a proper check before we build it.

**Later:**

- Play Store version (see risks).
- Memory and world-info tools for long novels.
- Support for other servers (any OpenAI-compatible endpoint) with a picker.

## 5. How it makes money

It does not. This is a personal tool, so there is no pricing, no payments and no accounts in the first version. If you later decide to share it with others or sell it, that is a separate decision (question 1 below), and the plan would grow to include accounts, payments and legal pages.

## 6. How it will be built, in plain words

- **A web app first, no server of our own.** The app is a set of files that live on free hosting and run entirely in your phone's browser. Your chats are stored on the device. There is no database to look after, no passwords and no secret keys. This is what removes the "backend stress".
- **It talks directly to your Colab session** through the link the notebook creates (KoboldCpp's own interface for streaming text).
- **Android:** you install it from the browser to your home screen. A Play Store wrapper is possible later.
- **Tools (my choices, recorded in .exe/DECISIONS.md):** React and TypeScript, Tailwind for styling, a service worker so it opens offline, and browser storage for chats. Free hosting on Cloudflare.

**Timeline (realistic, in sessions of work):**

| Phase  | What                                                 | Effort                                        |
| ------ | ---------------------------------------------------- | --------------------------------------------- |
| 2      | Brand and design with a clickable preview            | 1 session                                     |
| 3      | Foundation (project, hosting preview, test notebook) | 1 session                                     |
| 4      | Build the features above                             | 2 to 3 sessions                               |
| 5      | Quality, speed, security, accessibility checks       | 1 session                                     |
| 6      | Go live on a web link                                | 1 session                                     |
| 7 to 8 | Android and Play Store (only if you want it)         | 2 or more sessions, plus a 14-day tester wait |

## 7. Running costs

Exchange rate used: about 1,500 naira per US dollar (an estimate; check today's rate).

| Service                          | What it does                     | Free limit                          | At launch                                                    | At 10,000 users                |
| -------------------------------- | -------------------------------- | ----------------------------------- | ------------------------------------------------------------ | ------------------------------ |
| Cloudflare Workers Static Assets | Serves the app files             | Static requests free and unlimited  | 0                                                            | Not applicable (personal tool) |
| GitHub                           | Holds the code                   | Free                                | 0                                                            | Not applicable                 |
| Google Colab (free T4 GPU)       | Runs the models                  | Free, limited hours, can disconnect | 0                                                            | Not applicable                 |
| Google Drive                     | Stores 1 or 2 models             | 15 GB shared with Gmail and Photos  | 0                                                            | Not applicable                 |
| Domain name (optional)           | A short web address              | None                                | about 12 USD a year (18,000 naira)                           | Not applicable                 |
| Colab Pro (optional)             | More GPU time, fewer disconnects | None                                | about 10 USD a month (15,000 naira), check the current price | Not applicable                 |
| Your AI builder subscription     | Builds and maintains the app     | Depends on your plan                | Your existing plan                                           | Not applicable                 |

Running cost for the first version: 0 naira.

## 8. Assumptions (confirm or change)

1. It is a personal tool for you, not a product for sale (question 1).
2. No accounts or cloud sync in the first version; chats stay on your device.
3. The name is "Offline Writer" (your choice). The code repository is still called Novelist.
4. The look is calm and writer-focused: a dark reading mode first, with a light mode.
5. The app does not filter content. It is a neutral window onto your own models. What it writes is decided later, as you said.
6. The notebook starts the model; the app cannot start Colab for you.
7. Dolphin 2.9.4 uses the ChatML format, not Llama 3. I told you Llama 3 earlier; that was wrong, and the app will set formats from the model cards, checked at build time.
8. KoboldCpp allows requests from other websites by default and offers streaming. I could not confirm this from the web, so the first build step is a test against a mock server, and your first Colab run confirms it live.

## 9. Risks and what I found

- **Colab's rules (important).** Google's Colab FAQ restricts "remote access" style use and bypassing the notebook interface on free, no-credit sessions, and users report sessions being cut off when running web interfaces. The FAQ says these restrictions apply to free runtimes with no paid compute units. I could not confirm the exact wording for tunnels, so treat this as a real risk: a session can end without warning. Mitigations: the app works with any KoboldCpp or OpenAI-compatible link, so it is not locked to Colab; a paid Colab plan or a rented GPU (for example RunPod or Vast, usually well under 1 US dollar an hour) are fallbacks; I will check the live FAQ again before launch.
- **Sessions end.** Free Colab disconnects after inactivity and after a daily limit. The app saves everything on your device so nothing is lost, and shows a clear "session ended" screen with the restart steps.
- **Play Store.** Google has policies for apps that generate content with AI. An app that connects to unfiltered models may be refused or removed. A normal web app is not affected. Decide if you want the Play Store at all before we spend time on it.
- **Dolphin quality.** Your Dolphin file is IQ2_M, a very compressed version. Expect weaker writing from it than the others.
- **Drive space.** Your four files total roughly 15 GB, the whole free Drive allowance. Upload one or two, as you planned.
- **Heavy features:** AI is the core, but it runs on your own server, so there are no AI bills. The Tune lab is a moderate-sized feature and is held for later.

## 10. Questions for you (answer with letters; my recommendation is marked)

1. **Who is the app for?** A) Just me (recommended). B) Me and a few friends, free. C) A product I want to sell.
2. **Name.** A) Novelist (recommended, matches the repo). B) A different name; tell me.
3. **Saving your work.** A) On the device only, with export (recommended for now). B) Sign-in and sync across devices from day one.
4. **Android.** A) Install from the browser now, decide on the Play Store later (recommended). B) Plan a Play Store version in this build.
5. **Look.** A) Dark, calm, writer-first (recommended). B) Light. C) Show me both in the design preview.

## 11. "Before we begin": what only you can do

**Needed now**

- [ ] Answers to the five questions above. Free, 3 minutes.
- [ ] Upload one or two models to a "Models" folder in Google Drive. Free, about 30 to 60 minutes depending on your connection. You are already doing this.
- [ ] Run the tested notebook once in Colab and tell me whether you get fast text (I will give you the click-by-click steps in Phase 3). Free, about 10 minutes.

**Needed before launch**

- [ ] A free Cloudflare account. About 10 minutes. The click-by-click guide is in .exe/OWNER_TODO.md.
- [ ] A domain name (optional). About 12 US dollars a year.

**Needed for the Play Store (only if you choose it)**

- [ ] Play Console account (one-off fee, ID check), 12 testers for 14 days, and safe storage of the signing key. I will write the full guide if you go this way.

**Later (optional)**

- [ ] Colab Pro, a rented GPU, or Supabase for cloud sync.

A dollar card is not needed for the first version because everything is free.
