import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

/** A bottom sheet on phones and a side panel on wide screens. Closes with Escape or a tap outside. */
export function Sheet({
  open,
  onClose,
  title,
  closeLabel,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    ref.current?.querySelector<HTMLElement>('button, input, select')?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <>
      <div className={`scrim${open ? ' open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside
        ref={ref}
        className={`sheet gut${open ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        aria-hidden={!open}
      >
        <div className="grab" />
        <div className="sheet-in">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2>{title}</h2>
            <button className="icon-btn" type="button" onClick={onClose} aria-label={closeLabel}>
              ✕
            </button>
          </div>
          {children}
        </div>
      </aside>
    </>
  );
}
