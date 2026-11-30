/*
 * Pools stored runs into per-language accuracy. Nano results are pooled
 * for the running Chrome major version, because the on-device model ships
 * with Chrome; when none exist for this version, the newest other version
 * is used and the decision says so. Cloud results are pooled per cloud
 * model. Only runs from trusted measurers count when an allowlist is set,
 * because any visitor can write a run and runs move everyone's routes.
 */
import type { LangStats } from './decide.ts';
import type { MeasuredLang } from './languages.ts';
import { isInfrastructureError } from './errors.ts';
import { wilson } from './stats.ts';

/** StoredRun is the part of a run document coverage reads. */
export interface StoredRun {
  uid: string;
  deviceId: string;
  lang: MeasuredLang;
  model: 'nano' | 'cloud';
  cloudModel?: string;
  chromeMajor: number;
  correct: number;
  n: number;
  egressCount: number;
  errors?: Partial<Record<string, number>>;
  createdAt: Date;
}

/** CoverageScope limits pooling to every trusted device or to this one. */
export interface CoverageScope {
  chromeMajor: number;
  cloudModel: string;
  /** Empty means every measurer is trusted. */
  trustedUids: ReadonlySet<string>;
  deviceId?: string;
}

/** CoverageRow is one language's pooled result, for routing and display. */
export interface CoverageRow {
  stats: LangStats;
  lastMeasured: Date;
  devices: number;
}

/** aggregate pools runs into one row per measured language. */
export function aggregate(
  runs: readonly StoredRun[],
  scope: CoverageScope,
): Map<MeasuredLang, CoverageRow> {
  const usable = runs.filter(
    (run) =>
      !hasInfrastructureFailures(run) &&
      (scope.trustedUids.size === 0 || scope.trustedUids.has(run.uid)) &&
      (scope.deviceId === undefined || run.deviceId === scope.deviceId),
  );
  const byLang = new Map<MeasuredLang, StoredRun[]>();
  for (const run of usable) byLang.set(run.lang, [...(byLang.get(run.lang) ?? []), run]);

  const rows = new Map<MeasuredLang, CoverageRow>();
  for (const [lang, langRuns] of byLang) {
    const nanoAll = langRuns.filter((r) => r.model === 'nano' && r.egressCount === 0);
    const cloud = langRuns.filter((r) => r.model === 'cloud' && r.cloudModel === scope.cloudModel);
    let nano = nanoAll.filter((r) => r.chromeMajor === scope.chromeMajor);
    let otherChromeMajor: number | undefined;
    if (nano.length === 0 && nanoAll.length > 0) {
      otherChromeMajor = Math.max(...nanoAll.map((r) => r.chromeMajor));
      nano = nanoAll.filter((r) => r.chromeMajor === otherChromeMajor);
    }
    if (nano.length === 0 || cloud.length === 0) continue;
    const stats: LangStats = { nano: pool(nano), cloud: pool(cloud) };
    if (otherChromeMajor !== undefined) stats.otherChromeMajor = otherChromeMajor;
    const used = [...nano, ...cloud];
    rows.set(lang, {
      stats,
      lastMeasured: new Date(Math.max(...used.map((r) => r.createdAt.getTime()))),
      devices: new Set(used.map((r) => r.deviceId)).size,
    });
  }
  return rows;
}

function pool(runs: readonly StoredRun[]) {
  const correct = runs.reduce((sum, r) => sum + r.correct, 0);
  const n = runs.reduce((sum, r) => sum + r.n, 0);
  return wilson(correct, n);
}

// Runs stored before rate limits were retried counted each 429 as a wrong
// answer, which understates the model. Such a run is left out of pooling
// rather than corrected, because the missing answers cannot be recovered.
function hasInfrastructureFailures(run: StoredRun): boolean {
  return Object.entries(run.errors ?? {}).some(
    ([code, count]) => isInfrastructureError(code) && (count ?? 0) > 0,
  );
}
