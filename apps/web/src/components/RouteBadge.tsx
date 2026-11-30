import type { Route } from '@ede/core';
import { copy } from '../copy.ts';

// Icons repeat the route in shape, so it never depends on colour alone.
const CHIP_ICON = (
  <svg
    aria-hidden="true"
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
  >
    <rect x="4" y="4" width="8" height="8" rx="1" />
    <path d="M6 1v3M10 1v3M6 12v3M10 12v3M1 6h3M1 10h3M12 6h3M12 10h3" />
  </svg>
);
const CLOUD_ICON = (
  <svg
    aria-hidden="true"
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
  >
    <path d="M4.5 12.5h7.5a3 3 0 0 0 .4-6A4.5 4.5 0 0 0 3.8 7.7 2.5 2.5 0 0 0 4.5 12.5Z" />
  </svg>
);

/** RouteBadge names where a message ran, with an icon and text. */
export function RouteBadge({ route }: { route: Route }) {
  if (route === 'cloud') {
    return (
      <span className="badge badge--cloud">
        {CLOUD_ICON}
        {copy.inbox.cloud}
      </span>
    );
  }
  if (route === 'blocked') return <span className="badge badge--blocked">{copy.inbox.notRun}</span>;
  return (
    <span className="badge badge--device">
      {CHIP_ICON}
      {copy.inbox.onDevice}
    </span>
  );
}
