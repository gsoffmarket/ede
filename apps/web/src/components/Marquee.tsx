import { copy } from '../copy.ts';

/**
 * Marquee runs the ten measured languages, in their own names, across a
 * black band: Slush's tape motif. The list is doubled so the loop is
 * seamless; the copy is hidden from assistive technology and the motion
 * stops under prefers-reduced-motion.
 */
export function Marquee({ tone = 'ink' }: { tone?: 'ink' | 'sun' }) {
  const names = copy.marquee.languages;
  return (
    <div className={`marquee${tone === 'sun' ? ' marquee--sun' : ''}`} aria-hidden="true">
      <div className="marquee__track">
        {[...names, ...names].map((name, index) => (
          <span key={index} className="marquee__item">
            {name}
            <span className="marquee__star">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
