import type { ReactNode } from 'react';

/** The bar at the top of every screen: something on the left, a title, and buttons on the right. */
export function TopBar({
  left,
  title,
  subtitle,
  right,
}: {
  left?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <header className="top">
      <div className="top-in gut bar">
        {left}
        <div className="bar-mid">
          <h1 className="bar-title">{title}</h1>
          {subtitle}
        </div>
        {right}
      </div>
    </header>
  );
}
