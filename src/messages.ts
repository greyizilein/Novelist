/** Every word the user reads lives here. Voice rules: docs/content-guide.md. */
export const msg = {
  appName: 'Offline Writer',
  tagline: 'Your models. Your words.',
  nav: { drafts: 'Drafts', prompts: 'Prompts', session: 'Session', settings: 'Settings' },
  status: {
    none: 'No session',
    connecting: 'Connecting…',
    ended: 'Session ended',
    on: (model: string, speed: number) =>
      speed > 0 ? `${model} · ${Math.round(speed)} tok/s` : model,
  },
  welcome: {
    lead: 'Write with the AI models you already own, running fast on a free cloud GPU. Start a session, tap one link, write.',
    cta: 'Get started',
    steps: [
      ['Start a session', 'Open the notebook in Colab and press Run all. It loads your model.'],
      [
        'Tap the link it prints',
        'Offline Writer connects by itself and sets the right format for the model.',
      ],
      ['Write', 'Your drafts stay on this device. Export them whenever you like.'],
    ],
  },
  session: {
    eyebrow: 'Session',
    headingNone: 'Start a session',
    headingOn: 'You are connected',
    headingEnded: 'Session ended',
    headingConnecting: 'Connecting',
    steps: [
      ['Open the notebook in Colab', 'Sign in to Google, then open the Offline Writer notebook.'],
      [
        'Pick your model, then press Run all',
        'In Colab, choose Runtime, then Run all. Allow Google Drive when asked.',
      ],
      [
        'Tap the Offline Writer link',
        'After about a minute it appears at the bottom of the notebook. Tapping it connects this app.',
      ],
    ],
    getNotebook: 'Get the notebook',
    pasteLabel: 'Or paste the session link',
    pastePlaceholder: 'https://random-words.trycloudflare.com',
    connect: 'Connect',
    freeNote:
      'Free Colab sessions can end after 30 to 90 minutes without activity. Your drafts stay on this device.',
    liveNote:
      'This session may end after 30 to 90 minutes without activity. You will see a clear message, and your drafts stay on this device.',
    saveHours:
      'When you finish, stop the session in Colab too: choose Runtime, then Disconnect and delete runtime. It saves your free GPU hours.',
    connected: 'Connected',
    startWriting: 'Start writing',
    disconnect: 'Disconnect',
    endedBody:
      'Colab stopped the session. This usually happens after a long pause or when the daily free limit is reached.',
    endedSafe: 'Your drafts are safe on this device. Start a new session to keep writing.',
    startNew: 'Start a new session',
    kvFormat: 'Format',
    kvSize: 'Model file',
    kvContext: 'Context',
    kvSpeed: 'Speed',
    formatAuto: (label: string) => `${label}, set automatically`,
    formatUnknown: (label: string) => `${label}, please check`,
    unknownModelHelp:
      'I do not recognise this model. Pick the format its model page lists. ChatML is the usual guess.',
    contextValue: (n: number) => `${n.toLocaleString('en-GB')} tokens`,
  },
  errors: {
    badLink:
      'That does not look like a session link. It should start with https:// and end with trycloudflare.com.',
    unreachable:
      'Could not reach the session. Check that the notebook is still running, then try the link again.',
    notKobold:
      'That address answered, but it is not a KoboldCpp session. Check you copied the right link.',
    timeout:
      'The session took too long to answer. If Colab is still starting, wait a minute and try again.',
  },
  placeholder: {
    title: (what: string) => `${what} arrives in the next build step`,
    body: 'The session and connection are working. This screen is built next.',
  },
} as const;
