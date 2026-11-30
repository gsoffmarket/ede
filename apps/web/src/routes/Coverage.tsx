import {
  CHROME_TESTED,
  decide,
  LANG_NAMES,
  MEASURED_LANGS,
  type CoverageRow,
  type MeasuredLang,
  type MeasureProgress,
  type Route,
} from '@ede/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { RouteBadge } from '../components/RouteBadge.tsx';
import { copy } from '../copy.ts';
import { CLOUD_PER_MINUTE, ede, useCoverage, useDevice } from '../ede.ts';
import { appVersion } from '../firebase.ts';
import { loadSets, type Sets } from '../sets.ts';

const FULL_PER_LABEL = 20;
const QUICK_PER_LABEL = 5;
const QUICK_LANGS: MeasuredLang[] = ['yo', 'pcm', 'en'];
const NANO_SECONDS_PER_CALL = 0.5;
const STABILITY_ITEMS = 20;
// Only one tab may measure at a time: two would share the cloud quota and
// the on-device model, and their egress counts would mix.
const MEASURE_LOCK = 'ede-measure';

type Status =
  | { kind: 'idle' }
  | { kind: 'measuring'; progress: MeasureProgress | null }
  | { kind: 'done'; message: string; warnings: string[] }
  | { kind: 'stopped' }
  | { kind: 'failed'; message: string };

/** Coverage shows measured accuracy per language and runs new measurements. */
export function Coverage() {
  const { device } = useDevice();
  const { config, runsLoaded, error } = useCoverage();
  const [scope, setScope] = useState<'all' | 'device'>('all');
  const [sets, setSets] = useState<Sets | null>(null);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    loadSets(MEASURED_LANGS).then(setSets, () => undefined);
  }, []);

  const rows = ede.coverage(scope);
  const nanoReady = device.apiPresent && device.availability === 'available';
  const measuring = status.kind === 'measuring';
  const thresholds = config?.thresholds ?? ede.thresholds;

  async function measure(languages: MeasuredLang[], perLabel: number, quick: boolean) {
    if (!sets) return;
    // The click is the user gesture Chrome needs to start a model download.
    // Not awaited: the SDK resolves only when the download finishes, which
    // can take many minutes, and requests route to the cloud meanwhile.
    void ede.prepareDevice().catch(() => undefined);
    const before = routesFor(ede.coverage('all'));
    const controller = new AbortController();
    abort.current = controller;
    setStatus({ kind: 'measuring', progress: null });
    const granted = await navigator.locks.request(
      MEASURE_LOCK,
      { ifAvailable: true },
      async (lock) => {
        if (!lock) return false;
        try {
          const outcomes = await ede.measure({
            sets: sets.byLang,
            languages,
            perLabel,
            quick,
            appVersion,
            signal: controller.signal,
            onProgress: (progress) => setStatus({ kind: 'measuring', progress }),
          });
          if (controller.signal.aborted) {
            setStatus({ kind: 'stopped' });
            return true;
          }
          const after = routesFor(ede.coverage('all'));
          const answers = outcomes.reduce(
            (sum, o) => sum + (o.nano?.n ?? 0) + (o.cloud?.n ?? 0),
            0,
          );
          const warnings = outcomes
            .filter((o) => o.nano?.discarded)
            .map((o) => copy.coverage.discarded(LANG_NAMES[o.lang], o.nano?.egressCount ?? 0));
          setStatus({
            kind: 'done',
            message: copy.coverage.success(outcomes.length, answers, routeChanges(before, after)),
            warnings,
          });
        } catch (caught) {
          setStatus({
            kind: 'failed',
            message: caught instanceof Error ? caught.message : String(caught),
          });
        }
        return true;
      },
    );
    if (!granted) setStatus({ kind: 'failed', message: copy.coverage.otherTab });
  }

  const fullMinutes = estimateMinutes(MEASURED_LANGS.length, FULL_PER_LABEL * 3);
  const quickMinutes = estimateMinutes(QUICK_LANGS.length, QUICK_PER_LABEL * 3);

  return (
    <main>
      <section className="band band--sky" aria-labelledby="coverage-title">
        <div className="stack">
          <h1 id="coverage-title" className="display display--page">
            {copy.coverage.title}
          </h1>
          <p className="subheading hero__subline">{copy.coverage.subline}</p>
          <p className="numeric">
            {copy.coverage.bar(
              thresholds.minLower,
              thresholds.maxGap,
              thresholds.minN,
              config?.fromDefaults ?? false,
            )}
          </p>
          <div className="actions">
            <button
              className="button button--primary"
              disabled={!nanoReady || measuring || !sets}
              onClick={() => void measure([...MEASURED_LANGS], FULL_PER_LABEL, false)}
            >
              {copy.coverage.measureFull(fullMinutes)}
            </button>
            <button
              className="button"
              disabled={!nanoReady || measuring || !sets}
              onClick={() => void measure(QUICK_LANGS, QUICK_PER_LABEL, true)}
            >
              {copy.coverage.measureQuick(quickMinutes)}
            </button>
            {measuring && (
              <button className="button" onClick={() => abort.current?.abort()}>
                {copy.coverage.stop}
              </button>
            )}
          </div>
          <div aria-live="polite" className="stack stack--tight">
            {!nanoReady && <p className="banner">{copy.coverage.noNano}</p>}
            {status.kind === 'measuring' && status.progress && (
              <>
                <p className="banner numeric">
                  {copy.coverage.measuring(
                    LANG_NAMES[status.progress.lang],
                    status.progress.nanoDone,
                    status.progress.cloudDone,
                    status.progress.total,
                    CLOUD_PER_MINUTE,
                  )}
                </p>
                <p className="banner numeric">
                  {copy.coverage.egress(status.progress.egressCount)}
                </p>
              </>
            )}
            {status.kind === 'done' && <p className="banner">{status.message}</p>}
            {status.kind === 'done' &&
              status.warnings.map((warning) => (
                <p key={warning} className="banner banner--error">
                  {warning}
                </p>
              ))}
            {status.kind === 'stopped' && <p className="banner">{copy.coverage.stopped}</p>}
            {status.kind === 'failed' && (
              <p className="banner banner--error">{copy.coverage.failed(status.message)}</p>
            )}
            {error && <p className="banner banner--error">{copy.coverage.loadError(error)}</p>}
          </div>
        </div>
      </section>

      <section className="band band--paper" aria-label={copy.coverage.title}>
        <div className="stack">
          <div className="actions" role="group" aria-label={copy.coverage.scopeLabel}>
            <button className="pill" aria-pressed={scope === 'all'} onClick={() => setScope('all')}>
              {copy.coverage.scopeAll}
            </button>
            <button
              className="pill"
              aria-pressed={scope === 'device'}
              onClick={() => setScope('device')}
            >
              {copy.coverage.scopeDevice}
            </button>
          </div>
          {!runsLoaded && !error && <p className="muted">{copy.coverage.loading}</p>}
          {runsLoaded && rows.size === 0 && <p className="muted">{copy.coverage.empty}</p>}
          {runsLoaded && rows.size > 0 && <Summary rows={rows} />}
          <CoverageTable rows={rows} />
        </div>
      </section>
    </main>
  );
}

function CoverageTable({ rows }: { rows: Map<MeasuredLang, CoverageRow> }) {
  const routes = useMemo(() => routesFor(rows), [rows]);
  const percent = (x: number) => `${Math.round(x * 100)}%`;
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label={copy.coverage.title}>
      <table className="table numeric">
        <thead>
          <tr>
            {Object.values(copy.coverage.columns).map((label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MEASURED_LANGS.map((lang) => {
            const row = rows.get(lang);
            const tested = CHROME_TESTED.has(lang);
            const stats = row?.stats;
            return (
              <tr key={lang}>
                <th scope="row">{LANG_NAMES[lang]}</th>
                <td>{tested ? copy.coverage.yes : copy.coverage.no}</td>
                <td>
                  {stats
                    ? `${percent(stats.nano.acc)} (${Math.round(stats.nano.lower * 100)}–${percent(stats.nano.upper)})`
                    : copy.coverage.notMeasured}
                </td>
                <td>{stats ? percent(stats.cloud.acc) : '—'}</td>
                <td>
                  {stats ? `${Math.round((stats.cloud.acc - stats.nano.acc) * 100)} pts` : '—'}
                </td>
                <td>{stats ? `${stats.nano.n} + ${stats.cloud.n}` : '—'}</td>
                <td>
                  {row
                    ? `${row.lastMeasured.toISOString().slice(0, 16).replace('T', ' ')} UTC${
                        stats?.otherChromeMajor
                          ? ` · ${copy.coverage.otherVersion(stats.otherChromeMajor)}`
                          : ''
                      }`
                    : '—'}
                </td>
                <td>
                  <span
                    className="route-cell"
                    title={stats ? undefined : copy.coverage.routeNotMeasured(tested)}
                  >
                    <RouteBadge route={routes.get(lang) ?? 'cloud'} />
                    {!measuredEnough(stats) && (
                      <span className="muted">{copy.coverage.defaultRoute}</span>
                    )}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// The route each language would take on a Chrome with Nano ready, from the
// same decide() every request uses.
function routesFor(rows: Map<MeasuredLang, CoverageRow>): Map<MeasuredLang, Route> {
  const routes = new Map<MeasuredLang, Route>();
  for (const lang of MEASURED_LANGS) {
    routes.set(
      lang,
      decide({
        lang: { code: lang, confidence: 1, source: 'rules' },
        stats: rows.get(lang)?.stats,
        thresholds: ede.thresholds,
        device: { apiPresent: true, availability: 'available', online: true },
        privacy: 'default',
        chromeMajor: ede.chromeMajor,
      }).route,
    );
  }
  return routes;
}

function routeChanges(before: Map<MeasuredLang, Route>, after: Map<MeasuredLang, Route>): string {
  const toCloud: string[] = [];
  const toDevice: string[] = [];
  for (const lang of MEASURED_LANGS) {
    if (before.get(lang) === after.get(lang)) continue;
    (after.get(lang) === 'cloud' ? toCloud : toDevice).push(LANG_NAMES[lang]);
  }
  return toCloud.length + toDevice.length === 0
    ? copy.coverage.noRouteChanges
    : `Routing updated: ${copy.coverage.routeChanges(toCloud, toDevice)}`;
}

function estimateMinutes(languages: number, perLanguage: number): number {
  const cloudMinutes = (languages * perLanguage) / CLOUD_PER_MINUTE;
  const nanoMinutes = (languages * (perLanguage + STABILITY_ITEMS) * NANO_SECONDS_PER_CALL) / 60;
  return Math.ceil(cloudMinutes + nanoMinutes);
}

function measuredEnough(stats: CoverageRow['stats'] | undefined): boolean {
  const minN = ede.thresholds.minN;
  return !!stats && stats.nano.n >= minN && stats.cloud.n >= minN;
}

// Summary turns the table into its headline: how many languages measured
// on-device, how many to the cloud, how much evidence, and the egress fact
// the Firestore rules guarantee for every stored on-device run.
function Summary({ rows }: { rows: Map<MeasuredLang, CoverageRow> }) {
  const routes = routesFor(rows);
  const measured = MEASURED_LANGS.filter((lang) => measuredEnough(rows.get(lang)?.stats));
  const onDevice = measured.filter((lang) => routes.get(lang) === 'device').length;
  const answers = [...rows.values()].reduce(
    (sum, row) => sum + row.stats.nano.n + row.stats.cloud.n,
    0,
  );
  return (
    <ul className="summary" aria-label={copy.coverage.title}>
      <li className="summary__sticker summary__sticker--device">
        {copy.coverage.summaryDevice(onDevice)}
      </li>
      <li className="summary__sticker summary__sticker--cloud">
        {copy.coverage.summaryCloud(measured.length - onDevice)}
      </li>
      <li className="summary__sticker">
        {copy.coverage.summaryUnmeasured(MEASURED_LANGS.length - measured.length)}
      </li>
      <li className="summary__sticker summary__sticker--answers">
        {copy.coverage.summaryAnswers(answers)}
      </li>
      <li className="summary__sticker summary__sticker--egress">{copy.coverage.summaryEgress}</li>
    </ul>
  );
}
