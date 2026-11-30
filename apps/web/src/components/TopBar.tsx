import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { copy } from '../copy.ts';
import { useDevice } from '../ede.ts';
import { GitHubButton, GitHubIcon, REPOSITORY_URL } from './GitHubLink.tsx';
import { navigate, usePath } from '../router.ts';

const PAGES = [
  ['/', copy.nav.inbox],
  ['/coverage', copy.nav.coverage],
  ['/install', copy.nav.install],
  ['/docs', copy.nav.docs],
  ['/data', copy.nav.data],
  ['/device', copy.nav.device],
] as const;

/** Link navigates in-app on a plain click and keeps native behaviour otherwise. */
export function Link({
  to,
  className,
  onNavigate,
  children,
}: {
  to: string;
  className?: string;
  onNavigate?: () => void;
  children: ReactNode;
}) {
  const path = usePath();
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    navigate(to);
    onNavigate?.();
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

/**
 * TopBar is the brand lockup, the page navigation and the device status.
 * On wide screens the pages sit in one segmented track; on narrow screens
 * they move into a disclosure sheet so the header stays a single row.
 */
export function TopBar({ privateMode }: { privateMode: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const sheetId = useId();
  const sheet = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const path = usePath();

  useEffect(() => setMenuOpen(false), [path]);
  useEffect(() => {
    if (!menuOpen) return;
    sheet.current?.querySelector('a')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButton.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <header className="topbar">
      <Link to="/" className="brand">
        <img className="brand__mark" src="/logo-mark.svg" alt="" width="54" height="54" />
        <span className="brand__text">
          <span className="brand__name">Ede</span>
          <span className="brand__descriptor">{copy.nav.descriptor}</span>
        </span>
      </Link>

      <nav className="topbar__nav" aria-label={copy.nav.label}>
        <ul className="track">
          {PAGES.map(([to, label]) => (
            <li key={to}>
              <Link to={to} className="track__link">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="topbar__end">
        <DeviceChip privateMode={privateMode} />
        <GitHubButton />
        <button
          ref={menuButton}
          className="menu-button"
          aria-expanded={menuOpen}
          aria-controls={sheetId}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="menu-button__icon" aria-hidden="true" data-open={menuOpen} />
          {menuOpen ? copy.nav.close : copy.nav.menu}
        </button>
      </div>

      <div id={sheetId} ref={sheet} className="sheet" hidden={!menuOpen}>
        <nav aria-label={copy.nav.label}>
          <ul className="sheet__list">
            {PAGES.map(([to, label], index) => (
              <li key={to}>
                <Link to={to} className="sheet__link" onNavigate={() => setMenuOpen(false)}>
                  <span className="sheet__index" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {label}
                  <span className="sheet__arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <a className="sheet__link sheet__link--github" href={REPOSITORY_URL}>
                <span className="sheet__index" aria-hidden="true">
                  <GitHubIcon size={14} />
                </span>
                GitHub
                <span className="sheet__arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
            </li>
          </ul>
        </nav>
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
    state === 'available'
      ? 'chip--ready'
      : state === 'private'
        ? 'chip--private'
        : state === 'downloadable' || state === 'downloading'
          ? 'chip--warn'
          : state === 'checking'
            ? ''
            : 'chip--off';
  return (
    <span className={`chip status-chip ${tone}`} title={copy.chipDetail[state]} role="status">
      <span className="status-chip__dot" aria-hidden="true" />
      <span className="status-chip__long">{copy.chip[state]}</span>
      <span className="status-chip__short" aria-hidden="true">
        {copy.chipShort[state]}
      </span>
    </span>
  );
}
