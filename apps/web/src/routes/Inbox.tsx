import {
  LANG_NAMES,
  MEASURED_LANGS,
  type MeasuredLang,
  type Privacy,
  type Route,
  type RunResult,
  type SentimentLabel,
} from '@ede/core';
import { useEffect, useMemo, useState } from 'react';
import { Composer } from '../components/Composer.tsx';
import { GitHubIcon, REPOSITORY_URL } from '../components/GitHubLink.tsx';
import { HeroCollage } from '../components/HeroCollage.tsx';
import { Marquee } from '../components/Marquee.tsx';
import { RouteBadge } from '../components/RouteBadge.tsx';
import { Link } from '../components/TopBar.tsx';
import { WhyDialog } from '../components/WhyDialog.tsx';
import { copy } from '../copy.ts';
import { ede } from '../ede.ts';
import { loadSets, type SetItem } from '../sets.ts';

type Result = RunResult<SentimentLabel>;
type RouteFilter = 'all' | 'device' | 'cloud';

// Twelve cards fill a 3x4 grid on desktop; the rest wait behind a button.
const PREVIEW_COUNT = 12;

/** Inbox sorts 40 real labelled messages, each on the model Ede picks. */
export function Inbox({
  privacy,
  onPrivacyChange,
}: {
  privacy: Privacy;
  onPrivacyChange: (p: Privacy) => void;
}) {
  const [why, setWhy] = useState<WhySubject | null>(null);
  const [typed, setTyped] = useState<{ text: string; result: Result } | null>(null);
  const [messages, setMessages] = useState<SetItem[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [results, setResults] = useState(new Map<string, Result>());
  const [progress, setProgress] = useState<{
    done: number;
    current?: SetItem;
    route?: Route;
  } | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [langFilter, setLangFilter] = useState<MeasuredLang | 'all'>('all');
  const [routeFilter, setRouteFilter] = useState<RouteFilter>('all');

  useEffect(() => {
    loadSets(MEASURED_LANGS)
      .then((sets) => setMessages(interleave(sets.inbox)))
      .catch(() => setLoadFailed(true));
  }, []);

  const sorting = progress !== null && progress.done < (messages?.length ?? 0);

  async function sortAll() {
    if (!messages) return;
    // The click is the user gesture Chrome needs to start a model download.
    // Not awaited: the SDK resolves only when the download finishes, which
    // can take many minutes, and requests route to the cloud meanwhile.
    void ede.prepareDevice().catch(() => undefined);
    setResults(new Map());
    let done = 0;
    setProgress({ done });
    const record = (item: SetItem, result: Result) => {
      done += 1;
      setResults((previous) => new Map(previous).set(item.id, result));
      setProgress({ done, current: item, route: result.decision.route });
    };
    const deviceQueue: SetItem[] = [];
    const cloudQueue: SetItem[] = [];
    for (const item of messages) {
      (ede.route(item.text, privacy).route === 'cloud' ? cloudQueue : deviceQueue).push(item);
    }
    const lane = async (queue: SetItem[]) => {
      for (let item = queue.shift(); item; item = queue.shift()) {
        record(item, await ede.run(item.text, 'inbox', privacy));
      }
    };
    // Ede serialises device calls and paces cloud calls itself; one lane
    // each lets device rows finish while cloud rows wait for their slot.
    await Promise.all([lane(deviceQueue), lane(cloudQueue)]);
    await ede.flush().catch(() => undefined);
  }

  const visible = useMemo(
    () =>
      (messages ?? []).filter((item) => {
        if (langFilter !== 'all' && item.lang !== langFilter) return false;
        if (routeFilter === 'all') return true;
        const route = results.get(item.id)?.decision.route;
        return routeFilter === 'cloud'
          ? route === 'cloud'
          : route === 'device' || route === 'device_only';
      }),
    [messages, langFilter, routeFilter, results],
  );

  const summary = summarise(results);
  const languagesShown = new Set(messages?.map((m) => m.lang)).size;

  return (
    <main>
      <section className="band band--sky" aria-labelledby="hero-title">
        <div className="hero hero--split">
          <div className="hero__main">
            <h1 id="hero-title" className="display">
              {copy.inbox.heroTitleLead}{' '}
              <span className="display__mark">{copy.inbox.heroTitleTurn}</span>
            </h1>
            <p className="subheading hero__subline">{copy.inbox.heroSubline}</p>
            <div className="actions">
              <button
                className="button button--primary"
                onClick={() => void sortAll()}
                disabled={!messages || sorting}
              >
                {copy.inbox.sortAll}
              </button>
              <Link to="/coverage" className="button">
                {copy.inbox.measure}
              </Link>
              <Link to="/install" className="button">
                {copy.inbox.addToApp}
              </Link>
              <a className="button" href={REPOSITORY_URL}>
                <GitHubIcon />
                {copy.inbox.viewSource}
              </a>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={privacy === 'device_only'}
                onChange={(event) =>
                  onPrivacyChange(event.target.checked ? 'device_only' : 'default')
                }
              />
              <span className="toggle__text">
                <strong>{copy.inbox.privateLabel}</strong>
                <span className="muted">{copy.inbox.privateHelp}</span>
              </span>
            </label>
          </div>
          <HeroCollage />
        </div>
      </section>

      <Marquee />

      <section className="band band--paper" aria-labelledby="how-title">
        <div className="stack">
          <h2 id="how-title" className="heading">
            {copy.how.title}
          </h2>
          <ol className="how">
            {copy.how.steps.map((step, index) => (
              <li key={step.title} className={`how__step how__step--${index + 1}`}>
                <span className="how__number" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="how__title">{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
          {!showAll &&
            langFilter === 'all' &&
            routeFilter === 'all' &&
            visible.length > PREVIEW_COUNT && (
              <div className="actions actions--center">
                <button className="button" onClick={() => setShowAll(true)}>
                  {copy.inbox.showAll(visible.length)}
                </button>
              </div>
            )}
        </div>
      </section>

      <section className="band band--mist" aria-labelledby="inbox-title">
        <div className="stack">
          <header className="stack stack--tight">
            <h2 id="inbox-title" className="heading">
              {copy.inbox.sectionTitle}
            </h2>
            {messages && (
              <p className="muted">{copy.inbox.sectionSubtitle(messages.length, languagesShown)}</p>
            )}
          </header>

          <Composer privacy={privacy} onResult={(text, result) => setTyped({ text, result })} />
          {typed && (
            <div className="card">
              <ResultDetails
                result={typed.result}
                onWhy={() =>
                  setWhy({
                    text: typed.text,
                    textLang: htmlLang(typed.result.decision.lang.code),
                    decision: typed.result.decision,
                  })
                }
              />
            </div>
          )}

          <div className="actions" role="group" aria-label="Filter by language">
            <FilterPill pressed={langFilter === 'all'} onClick={() => setLangFilter('all')}>
              {copy.inbox.allLanguages}
            </FilterPill>
            {MEASURED_LANGS.map((lang) => (
              <FilterPill
                key={lang}
                pressed={langFilter === lang}
                onClick={() => setLangFilter(lang)}
              >
                {LANG_NAMES[lang]}
              </FilterPill>
            ))}
          </div>
          <div className="actions" role="group" aria-label="Filter by route">
            <FilterPill
              pressed={routeFilter === 'device'}
              onClick={() => setRouteFilter(routeFilter === 'device' ? 'all' : 'device')}
            >
              {copy.inbox.onDevice}
            </FilterPill>
            <FilterPill
              pressed={routeFilter === 'cloud'}
              onClick={() => setRouteFilter(routeFilter === 'cloud' ? 'all' : 'cloud')}
            >
              {copy.inbox.cloud}
            </FilterPill>
          </div>

          <div aria-live="polite">
            {loadFailed && <p className="banner banner--error">{copy.inbox.loadFailed}</p>}
            {progress && sorting && progress.current && progress.route && (
              <p className="banner">
                {copy.inbox.sorting(
                  progress.done,
                  messages?.length ?? 0,
                  LANG_NAMES[progress.current.lang],
                  progress.route === 'cloud' ? copy.inbox.cloud : copy.inbox.onDevice,
                )}
              </p>
            )}
            {progress && !sorting && (
              <p className="banner">
                {copy.inbox.sorted(results.size, summary.device, summary.cloud, summary.errors)}
              </p>
            )}
          </div>

          {messages && results.size === 0 && !sorting && (
            <p className="muted">{copy.inbox.emptyUnsorted}</p>
          )}
          {messages && visible.length === 0 && (
            <div className="actions">
              <p>{copy.inbox.emptyFilter}</p>
              <button
                className="button"
                onClick={() => {
                  setLangFilter('all');
                  setRouteFilter('all');
                }}
              >
                {copy.inbox.clearFilters}
              </button>
            </div>
          )}

          <ol className="messages">
            {(showAll || langFilter !== 'all' || routeFilter !== 'all'
              ? visible
              : visible.slice(0, PREVIEW_COUNT)
            ).map((item) => (
              <MessageRow
                key={item.id}
                item={item}
                result={results.get(item.id)}
                onWhy={(result) =>
                  setWhy({
                    text: item.text,
                    textLang: htmlLang(item.lang),
                    decision: result.decision,
                    gold: item.label,
                  })
                }
              />
            ))}
          </ol>
        </div>
      </section>
      {why && <WhyDialog {...why} onClose={() => setWhy(null)} />}
    </main>
  );
}

function FilterPill(props: { pressed: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button className="pill" aria-pressed={props.pressed} onClick={props.onClick}>
      {props.children}
    </button>
  );
}

function MessageRow({
  item,
  result,
  onWhy,
}: {
  item: SetItem;
  result: Result | undefined;
  onWhy: (r: Result) => void;
}) {
  return (
    <li className="message card">
      <p className="message__eyebrow">{LANG_NAMES[item.lang]}</p>
      <p className="message__text" lang={htmlLang(item.lang)}>
        {item.text}
      </p>
      {result && <ResultDetails result={result} onWhy={() => onWhy(result)} />}
    </li>
  );
}

function ResultDetails({ result, onWhy }: { result: Result; onWhy: () => void }) {
  const { decision } = result;
  const lang = decision.lang;
  return (
    <div className="stack stack--tight">
      <div className="message__meta">
        <span className="badge">
          {lang.code === 'und'
            ? copy.inbox.unclearLanguage
            : copy.inbox.languageTag(LANG_NAMES[lang.code], lang.confidence)}
        </span>
        <RouteBadge route={decision.route} />
        {result.label && <span className="badge">{copy.labels[result.label]}</span>}
        {!result.ok && <span className="badge badge--error">{result.errorCode}</span>}
      </div>
      <p className="message__reason numeric">
        {decision.reasonText}
        {result.inferenceSource === 'in_cloud' && decision.route === 'device' && (
          <> · {copy.inbox.ranInCloud}</>
        )}
        {result.inferenceSource === 'on_device' && decision.route === 'cloud' && (
          <> · {copy.inbox.ranOnDevice}</>
        )}
      </p>
      {!result.ok && result.errorCode && (
        <p
          className={
            result.errorCode === 'PRIVATE_MODE_EGRESS' ? 'banner banner--error' : 'message__error'
          }
        >
          {decision.route === 'blocked'
            ? copy.errors.PRIVATE_MODE_NO_NANO
            : errorText(result.errorCode)}
        </p>
      )}
      <div className="actions">
        <button className="button button--small" onClick={onWhy}>
          {copy.inbox.whyRoute}
        </button>
      </div>
    </div>
  );
}

interface WhySubject {
  text: string;
  textLang: string;
  decision: Result['decision'];
  gold?: SentimentLabel;
}

// Romanised Hindi is tagged hi-Latn so screen readers pick the right voice.
function htmlLang(code: string): string {
  return code === 'hi' ? 'hi-Latn' : code === 'und' ? 'und' : code;
}

function errorText(code: string): string {
  return code in copy.errors && code !== 'unknown'
    ? (copy.errors[code as keyof typeof copy.errors] as string)
    : copy.errors.unknown(code);
}

function summarise(results: Map<string, Result>) {
  let device = 0;
  let cloud = 0;
  let errors = 0;
  for (const result of results.values()) {
    if (!result.ok) errors += 1;
    if (result.inferenceSource === 'on_device') device += 1;
    if (result.inferenceSource === 'in_cloud') cloud += 1;
  }
  return { device, cloud, errors };
}

// Show the languages mixed, as a real support inbox would receive them.
function interleave(items: SetItem[]): SetItem[] {
  const byLang = MEASURED_LANGS.map((lang) => items.filter((item) => item.lang === lang));
  const out: SetItem[] = [];
  for (let i = 0; out.length < items.length; i++) {
    for (const group of byLang) {
      const item = group[i];
      if (item) out.push(item);
    }
  }
  return out;
}
