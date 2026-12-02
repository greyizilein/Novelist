# Content guide

## Voice

- **Plain, not clipped.** Short sentences a tired person can follow at 1 a.m.
- **Calm, not cheerful.** No exclamation marks, no hype.
- **Specific, not vague.** Say what happened and what to do next.
- **Respectful of the writer.** The app never judges what is written and never lectures.

## Rules

- British spelling (humanise, colour). Dates like 2 December 2026. Numbers with commas (8,192).
- No em dashes. No words like seamless, powerful, unlock, supercharge.
- Buttons say what happens: "Start a new session", "Delete", "Copy notebook".
- Errors: what happened, then what to do. Never blame the user.
- Destructive actions name the consequence: "Delete 3 drafts and 3 prompts? This cannot be undone."
- All strings live in one messages file in the code.

## Word list (always use these)

| Use       | Never                                               |
| --------- | --------------------------------------------------- |
| Draft     | document, project, chat                             |
| Prompt    | system prompt, preset (except for settings presets) |
| Session   | server, backend, instance                           |
| Model     | engine, LLM                                         |
| Continue  | generate, complete                                  |
| Humaniser | humanizer                                           |
| Notebook  | script, colab file                                  |

## Key strings

- Welcome: "Your models. Your words." / "Write with the AI models you already own, running fast on a free cloud GPU. Start a session, tap one link, write."
- Not connected: "Start a session"
- Connected: "You are connected"
- Ended: "Colab stopped the session. This usually happens after a long pause or when the daily free limit is reached. Your drafts are safe on this device. Start a new session to keep writing."
- No session when pressing Continue: "Start a session first."
- Free-session note: "Free Colab sessions can end after about 90 minutes without activity. Your drafts stay on this device."
- Empty drafts: "No drafts yet" / "Start a draft, pick a prompt, and let the model carry on from your first line."
- Data note: "Drafts and prompts live only on this device."
