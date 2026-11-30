import { LANG_NAMES, type Comparison, type Decision, type SentimentLabel } from '@ede/core';
import { useEffect, useRef, useState } from 'react';
import { copy } from '../copy.ts';
import { ede } from '../ede.ts';
import { RouteBadge } from './RouteBadge.tsx';
import { Link } from './TopBar.tsx';

interface Props {
  text: string;
  textLang: string;
  decision: Decision;
  gold?: SentimentLabel;
  onClose: () => void;
}

const percent = (x: number) => `${Math.round(x * 100)}%`;

/** WhyDialog explains one routing decision from the evidence it used. */
export function WhyDialog({ text, textLang, decision, gold, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [comparison, setComparison] = useState<Awaited<ReturnType<typeof ede.compare>> | null>(
    null,
  );
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const { lang, thresholds } = decision;
  // Evidence comes from coverage, not the decision: Private mode and an
  // unavailable model decide without reading measurements, yet the
  // measurements still exist and are worth showing.
  const stats =
    decision.stats ?? (lang.code === 'und' ? undefined : ede.coverage('all').get(lang.code)?.stats);
  async function compare() {
    setComparing(true);
    setComparison(await ede.compare(text));
    setComparing(false);
  }

  return (
    <dialog ref={dialog} className="dialog" onClose={onClose} aria-labelledby="why-title">
      <div className="stack">
        <header className="dialog__header">
          <h2 id="why-title" className="heading">
            {copy.why.title}
          </h2>
          <button className="button" onClick={() => dialog.current?.close()}>
            {copy.why.close}
          </button>
        </header>
        <p className="message__text" lang={textLang}>
          {text}
        </p>
        <dl className="facts">
          <dt>{copy.why.language}</dt>
          <dd>
            {lang.code === 'und'
              ? copy.inbox.unclearLanguage
              : copy.why.languageValue(LANG_NAMES[lang.code], lang.confidence, lang.source)}
          </dd>
          <dt>{copy.why.route}</dt>
          <dd>
            <RouteBadge route={decision.route} />
          </dd>
          <dt>{copy.why.reason}</dt>
          <dd className="numeric">{decision.reasonText}</dd>
          <dt>{copy.why.evidence}</dt>
          <dd className="numeric">
            {stats
              ? copy.why.evidenceValue(
                  `${percent(stats.nano.acc)} (95% CI ${Math.round(stats.nano.lower * 100)}–${percent(stats.nano.upper)})`,
                  percent(stats.cloud.acc),
                  stats.nano.n,
                  stats.otherChromeMajor,
                )
              : copy.why.noEvidence}
          </dd>
          <dt>{copy.why.bar}</dt>
          <dd className="numeric">
            {copy.why.barValue(thresholds.minLower, thresholds.maxGap, thresholds.minN)}
          </dd>
          {gold && (
            <>
              <dt>{copy.why.goldTerm}</dt>
              <dd>{copy.labels[gold]}</dd>
            </>
          )}
        </dl>
        <div className="actions">
          <button
            className="button button--primary"
            onClick={() => void compare()}
            disabled={comparing}
          >
            {copy.inbox.runBoth}
          </button>
          <Link to="/coverage" className="button">
            {copy.why.toCoverage}
          </Link>
        </div>
        <div aria-live="polite">
          {comparing && <p className="banner">{copy.inbox.runningDevice}</p>}
          {comparison && <CompareResult comparison={comparison} />}
        </div>
      </div>
    </dialog>
  );
}

function CompareResult({
  comparison,
}: {
  comparison: { nano?: Comparison<SentimentLabel>; cloud: Comparison<SentimentLabel> };
}) {
  const describe = (c: Comparison<SentimentLabel>) =>
    c.label ? copy.why.answer(copy.labels[c.label], c.latencyMs) : (c.errorCode ?? 'UNKNOWN');
  return (
    <div className="card stack stack--tight">
      <h3 className="label">{copy.why.compareTitle}</h3>
      {comparison.nano ? (
        <p className="numeric">
          {copy.why.nano}: {describe(comparison.nano)}
        </p>
      ) : (
        <p>{copy.why.nanoUnavailable}</p>
      )}
      <p className="numeric">
        {copy.why.cloud}: {describe(comparison.cloud)}
      </p>
      {comparison.nano?.label && comparison.cloud.label && (
        <p>
          {comparison.nano.label === comparison.cloud.label ? copy.why.agree : copy.why.disagree}
        </p>
      )}
    </div>
  );
}
