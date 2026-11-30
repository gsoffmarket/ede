import { decide, LANG_NAMES, MEASURED_LANGS, type MeasuredLang } from '@ede/core';
import { copy } from '../copy.ts';
import { ede, useCoverage } from '../ede.ts';
import { RouteBadge } from './RouteBadge.tsx';

/**
 * HeroCollage is the sticker cluster beside the landing headline: the mark
 * and two route stickers. The stickers carry live measured results (the
 * best on-device language and the clearest cloud one) and fall back to the
 * plain promise when nothing has been measured yet.
 */
export function HeroCollage() {
  useCoverage();
  const rows = ede.coverage('all');
  const measured = MEASURED_LANGS.flatMap((lang) => {
    const row = rows.get(lang);
    if (!row) return [];
    const route = decide({
      lang: { code: lang, confidence: 1, source: 'rules' },
      stats: row.stats,
      thresholds: ede.thresholds,
      device: { apiPresent: true, availability: 'available', online: true },
      privacy: 'default',
      chromeMajor: ede.chromeMajor,
    });
    return route.reason === 'MEASURED_OK' || route.reason === 'MEASURED_BELOW_BAR'
      ? [{ lang, route, row }]
      : [];
  });
  const onDevice = measured
    .filter((m) => m.route.route === 'device')
    .sort((a, b) => b.row.stats.nano.acc - a.row.stats.nano.acc)[0];
  const toCloud = measured
    .filter((m) => m.route.route === 'cloud')
    .sort((a, b) => gap(b.lang) - gap(a.lang))[0];

  function gap(lang: MeasuredLang): number {
    const stats = rows.get(lang)?.stats;
    return stats ? stats.cloud.acc - stats.nano.acc : 0;
  }
  const score = (lang: MeasuredLang) => {
    const stats = rows.get(lang)?.stats;
    return stats
      ? copy.collage.score(
          LANG_NAMES[lang],
          Math.round(stats.nano.acc * 100),
          Math.round(stats.cloud.acc * 100),
        )
      : '';
  };

  return (
    <div className="collage" aria-label={copy.collage.label} role="group">
      <img className="collage__mark" src="/logo-mark.svg" alt="" width="300" height="300" />
      <p className="collage__sticker collage__sticker--device">
        <RouteBadge route="device" />
        {onDevice ? score(onDevice.lang) : copy.collage.deviceFallback}
      </p>
      <p className="collage__sticker collage__sticker--cloud">
        <RouteBadge route="cloud" />
        {toCloud ? score(toCloud.lang) : copy.collage.cloudFallback}
      </p>
    </div>
  );
}
