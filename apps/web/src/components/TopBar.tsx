import type { MouseEvent } from 'react';
import { copy } from '../copy.ts';
import { useDevice } from '../ede.ts';
import { navigate, usePath } from '../router.ts';

const PAGES = [
  ['/', copy.nav.inbox],
  ['/coverage', copy.nav.coverage],
  ['/install', copy.nav.install],
  ['/data', copy.nav.data],
  ['/device', copy.nav.device],
] as const;

/** Link navigates in-app on a plain click and keeps native behaviour otherwise. */
export function Link({
  to,
  className,
  children,
}: {
  to: string;
  className?: string;
  children: React.ReactNode;
}) {
  const path = usePath();
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    navigate(to);
  };
  return (
    <a
      href={to}
      className={className}
      aria-current={path === to ? 'page' : undefined}
      onClick={onClick}
    >
      {children}
    </a>
  );
}

export function TopBar({ privateMode }: { privateMode: boolean }) {
  return (
    <header className="topbar">
      <Link to="/" className="topbar__logo">
        <span aria-hidden="true">E</span>
        <span className="visually-hidden">Ede home</span>
      </Link>
      <nav className="topbar__nav" aria-label={copy.nav.label}>
        {PAGES.map(([to, label]) => (
          <Link key={to} to={to} className="pill">
            {label}
          </Link>
        ))}
      </nav>
      <div className="topbar__status">
        <DeviceChip privateMode={privateMode} />
      </div>
    </header>
  );
}

function DeviceChip({ privateMode }: { privateMode: boolean }) {
  const { device, checked } = useDevice();
  const state = !checked
    ? 'checking'
    : privateMode
      ? 'private'
      : !device.apiPresent
        ? 'noApi'
        : device.availability;
  const tone =
    state === 'available' || state === 'private'
      ? 'chip--ready'
      : state === 'downloadable' || state === 'downloading'
        ? 'chip--warn'
        : state === 'checking'
          ? ''
          : 'chip--off';
  return (
    <span className={`chip ${tone}`} title={copy.chipDetail[state]} role="status">
      <span aria-hidden="true">{state === 'available' || state === 'private' ? '●' : '○'}</span>
      {copy.chip[state]}
    </span>
  );
}
