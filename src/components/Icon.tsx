const PATHS = {
  drafts: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  prompts: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  session: 'M3.5 10a12 12 0 0 1 17 0M7 13.5a7 7 0 0 1 10 0M12 18h.01',
  settings:
    'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  menu: 'M4 7h16M4 12h16M4 17h16',
  plus: 'M12 5v14M5 12h14',
  send: 'M12 19V5M5 12l7-7 7 7',
  gear: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  back: 'M15 5l-7 7 7 7',
  play: 'M8 5l11 7-11 7z',
  stop: 'M7 7h10v10H7z',
  redo: 'M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6',
  copy: 'M8 8h11v11H8zM5 15V6a2 2 0 0 1 2-2h9',
  edit: 'M4 20h4L19 9l-4-4L4 16z',
  clip: 'M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7L9.2 17.2a1.7 1.7 0 0 1-2.4-2.4L14.5 7',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4',
  spark:
    'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z',
  close: 'M6 6l12 12M18 6L6 18',
  history:
    'M7 3h8l4 4v4M15 3v4h4M7 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4M17 13.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17 15.5v2l1.3.8',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="i"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      className="i"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      role="img"
      aria-label="Offline Writer"
    >
      <rect width="48" height="48" rx="11" fill="var(--surface-2)" stroke="var(--line)" />
      <path
        d="M14 15h20M14 22h14M14 29h8"
        stroke="var(--fg-2)"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <rect x="27" y="26" width="3.4" height="11" rx="1" fill="var(--accent)" />
    </svg>
  );
}
