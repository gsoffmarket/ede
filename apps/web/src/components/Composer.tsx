import {
  LANG_NAMES,
  type Decision,
  type Privacy,
  type RunResult,
  type SentimentLabel,
} from '@ede/core';
import { useEffect, useId, useState } from 'react';
import { copy } from '../copy.ts';
import { ede } from '../ede.ts';
import { RouteBadge } from './RouteBadge.tsx';

// Well under Gemini Nano's 9,216-token input cap.
const MESSAGE_LENGTH_MAX = 2000;
const IDENTIFY_DEBOUNCE_MS = 300;

/** Composer shows where a typed message will run before it is sent. */
export function Composer({
  privacy,
  onResult,
}: {
  privacy: Privacy;
  onResult: (text: string, result: RunResult<SentimentLabel>) => void;
}) {
  const id = useId();
  const [text, setText] = useState('');
  const [decision, setDecision] = useState<Decision | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (text.trim() === '') {
      setDecision(null);
      return;
    }
    const timer = setTimeout(() => setDecision(ede.route(text, privacy)), IDENTIFY_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, privacy]);

  async function send(sendPrivacy: Privacy) {
    setRunning(true);
    // The click is the user gesture Chrome needs to start a model download.
    // Not awaited: the SDK resolves only when the download finishes, which
    // can take many minutes, and requests route to the cloud meanwhile.
    void ede.prepareDevice().catch(() => undefined);
    onResult(text, await ede.run(text, 'composer', sendPrivacy));
    setRunning(false);
  }

  const routeWord = decision?.route === 'cloud' ? copy.inbox.cloud : copy.inbox.onDevice;
  const languageName =
    decision && decision.lang.code !== 'und'
      ? LANG_NAMES[decision.lang.code]
      : copy.inbox.unclearLanguage;

  return (
    <div className="card stack stack--tight">
      <label htmlFor={id} className="label">
        {copy.inbox.composerLabel}
      </label>
      <textarea
        id={id}
        className="composer__input"
        value={text}
        maxLength={MESSAGE_LENGTH_MAX}
        placeholder={copy.inbox.composerPlaceholder}
        onChange={(event) => setText(event.target.value)}
        rows={3}
      />
      <div aria-live="polite">
        {decision && (
          <p className="numeric composer__presend">
            <RouteBadge route={decision.route} />{' '}
            {copy.inbox.preSend(routeWord, languageName, decision.reasonText)}
          </p>
        )}
      </div>
      <div className="actions">
        <button
          className="button button--primary"
          disabled={!decision || running}
          onClick={() => void send(privacy)}
        >
          {copy.inbox.send}
        </button>
        {decision?.route === 'cloud' && (
          <button className="button" disabled={running} onClick={() => void send('device_only')}>
            {copy.inbox.keepOnDevice}
          </button>
        )}
      </div>
    </div>
  );
}
