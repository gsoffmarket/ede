import { useEffect, useState } from 'react';
import { copy } from '../copy.ts';
import { ede, useDevice } from '../ede.ts';

// Chrome shipped the Prompt API to the web in version 148.
const CHROME_MAJOR_MIN = 148;

type Download =
  { kind: 'idle' } | { kind: 'running'; percent: number } | { kind: 'done' } | { kind: 'failed' };

/** Device checks, live, whether this computer can run Gemini Nano. */
export function Device() {
  const { device, checked } = useDevice();
  const [chromeFull, setChromeFull] = useState<string | null>(null);
  const chromeMajor = Number.parseInt(chromeFull ?? '0', 10);
  const [download, setDownload] = useState<Download>({ kind: 'idle' });

  useEffect(() => {
    const match = /Chrome\/([\d.]+)/.exec(navigator.userAgent);
    setChromeFull(ede.chromeMajor ? String(ede.chromeMajor) : (match?.[1] ?? null));
  }, [checked]);

  async function getNano() {
    setDownload({ kind: 'running', percent: 0 });
    try {
      await ede.prepareDevice((fraction) =>
        setDownload({ kind: 'running', percent: Math.round(fraction * 100) }),
      );
      setDownload({ kind: 'done' });
    } catch {
      setDownload({ kind: 'failed' });
    }
  }

  const canDownload =
    device.apiPresent &&
    (device.availability === 'downloadable' || device.availability === 'downloading');
  return (
    <main>
      <section className="band band--sky">
        <div className="stack">
          <h1 className="display display--page">{copy.device.title}</h1>
          <p className="subheading hero__subline">{copy.device.endUser}</p>
        </div>
      </section>
      <section className="band band--paper">
        <div className="stack">
          <dl className="facts facts--checks card">
            <dt>
              <Check ok={chromeMajor >= CHROME_MAJOR_MIN} />
              {copy.device.chrome}
            </dt>
            <dd>
              {copy.device.chromeValue(chromeFull)} ·{' '}
              <span className="muted">{copy.device.chromeNeed}</span>
            </dd>
            <dt>
              <Check ok={device.apiPresent} />
              {copy.device.api}
            </dt>
            <dd>{device.apiPresent ? copy.device.present : copy.device.absent}</dd>
            <dt>
              <Check ok={device.availability === 'available'} />
              {copy.device.availability}
            </dt>
            <dd>
              <span role="status">{checked ? device.availability : copy.chip.checking}</span>
            </dd>
          </dl>
          <div className="actions">
            <button
              className="button button--primary"
              disabled={!canDownload || download.kind === 'running'}
              onClick={() => void getNano()}
            >
              {copy.device.download}
            </button>
          </div>
          <div aria-live="polite">
            {download.kind === 'running' && (
              <p className="banner numeric">{copy.device.downloading(download.percent)}</p>
            )}
            {download.kind === 'done' && <p className="banner">{copy.device.downloaded}</p>}
            {download.kind === 'failed' && (
              <p className="banner banner--error">{copy.device.downloadFailed}</p>
            )}
          </div>
          <h2 className="heading">{copy.device.requirementsTitle}</h2>
          <ul className="list">
            {copy.device.requirements.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p>{copy.device.managed}</p>
        </div>
      </section>
    </main>
  );
}

function Check({ ok }: { ok: boolean }) {
  return (
    <span
      className={`check ${ok ? 'check--pass' : 'check--fail'}`}
      role="img"
      aria-label={ok ? copy.device.pass : copy.device.fail}
    >
      {ok ? '✓' : '✕'}
    </span>
  );
}
