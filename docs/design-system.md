# Design system

The working reference is the clickable preview (docs/design/preview.html). Tokens live in its `:root` block and move into the app's theme file in Phase 3.

## Principles

1. **The manuscript is the brightest thing on screen.** Chrome stays quiet.
2. **Your words and the model's words are always told apart**, by a thin blue pencil rule beside the model's text, not by colour fills.
3. **One calm reading column.** About 62 characters wide on every screen size.
4. **Nothing technical needs explaining.** The model's format, speed and size are shown, set for you, never asked for.

## Tokens

- Colour: see docs/brand.md. Dark is the default; light follows the device or a switch in Settings.
- Space: 4 px base (4, 8, 12, 16, 24, 32). Side gutter 16 px minimum.
- Radius: 10 px controls, 14 px cards, 20 px sheets, pill for chips and status.
- Motion: 200 to 250 ms for sheets and toasts; the caret blinks once a second. Everything stops with reduced-motion.
- Breakpoint: below 880 px a bottom tab bar; from 880 px a left sidebar and settings open as a right-hand panel.

## Components

Buttons (primary, secondary, ghost, danger; 48 px, small 44 px), icon buttons (44 px), text input, select, textarea, slider with live value, segmented control, chips (presets), tags, cards, list rows, steps list, note, bottom sheet (right panel on desktop), toast, status pill, caret, empty state, confirm-in-place for delete.

## Screens (all in the preview)

1. Chat (home): top bar with a chats menu, the chat title and connection status, a + for a new chat and a gear for Settings; messages as bubbles; Send or Stop; Copy, Regenerate and Continue on the last reply
2. Setup: a four-step swipeable onboarding (how it should behave, model, creativity, Open Colab), shown first time and from Settings
3. Settings (gear): connection, prompts, model settings, look, your data, advanced
4. Session: not connected, connected, ended
5. Drafts (list and empty state)
6. Write (streaming, Stop, Regenerate, Edit, Copy, prompt sheet, settings sheet)
7. Prompts (list, expand to edit, new)
8. Settings (model settings and presets, look, your data)
9. Get the notebook (Drive or Hugging Face link, context size)

## States every screen must handle

Loading (skeleton, or plain "Connecting…"), empty, error, offline (the app shell and drafts work without internet; generating does not), session ended, success.

## Accessibility (WCAG 2.2 AA)

Text contrast 4.5:1 or better; touch targets 44 px or more; visible focus ring; labels on every control; status changes announced (live regions on the status pill and speed readout); sheets close with Escape; works with larger text; reduced motion respected.
