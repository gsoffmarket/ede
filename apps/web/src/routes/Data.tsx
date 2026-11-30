import { LANG_NAMES, MEASURED_LANGS, type MeasuredLang } from '@ede/core';
import { useEffect, useState } from 'react';
import { copy } from '../copy.ts';
import report from '../generated/langid-report.json';

interface Manifest {
  seeds: { sample: number };
  languages: Record<
    MeasuredLang,
    { dataset: string; licence: string; items: number; usableTestRows: number }
  >;
}

const SOURCES = [
  {
    name: 'AfriSenti-SemEval 2023',
    url: 'https://github.com/afrisenti-semeval/afrisent-semeval-2023',
    dataset: 'afrisenti-semeval/afrisent-semeval-2023',
    citation:
      'Muhammad, S. H., et al. (2023). AfriSenti: A Twitter Sentiment Analysis Benchmark for African Languages. arXiv:2302.08956.',
  },
  {
    name: 'Tweet Sentiment Multilingual (Cardiff NLP)',
    url: 'https://huggingface.co/datasets/cardiffnlp/tweet_sentiment_multilingual',
    dataset: 'cardiffnlp/tweet_sentiment_multilingual',
    citation:
      'Barbieri, F., Espinosa Anke, L., and Camacho-Collados, J. (2022). XLM-T: Multilingual Language Models in Twitter for Sentiment Analysis and Beyond. LREC 2022.',
  },
];

const percent = (x: number) => `${(x * 100).toFixed(1)}%`;

/** Data lists where the labelled messages come from and how well language ID does on them. */
export function Data() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  useEffect(() => {
    fetch('/sets/v1/manifest.json', { signal: AbortSignal.timeout(15_000) })
      .then((response) => (response.ok ? (response.json() as Promise<Manifest>) : null))
      .then(setManifest, () => undefined);
  }, []);

  return (
    <main>
      <section className="band band--sky">
        <div className="stack">
          <h1 className="display display--page">{copy.data.title}</h1>
          <p className="subheading hero__subline">{copy.data.intro}</p>
        </div>
      </section>
      <section className="band band--paper">
        <div className="stack">
          <div className="cards">
            {SOURCES.map((source) => {
              const langs = MEASURED_LANGS.filter(
                (lang) => manifest?.languages[lang]?.dataset === source.dataset,
              );
              return (
                <article key={source.name} className="card stack stack--tight">
                  <h2 className="subheading">
                    <a href={source.url}>{source.name}</a>
                  </h2>
                  <dl className="facts">
                    <dt>{copy.data.licence}</dt>
                    <dd>{langs[0] && manifest ? manifest.languages[langs[0]].licence : '—'}</dd>
                    <dt>{copy.data.languages}</dt>
                    <dd>{langs.map((lang) => LANG_NAMES[lang]).join(', ') || '—'}</dd>
                    <dt>{copy.data.citation}</dt>
                    <dd>{source.citation}</dd>
                  </dl>
                </article>
              );
            })}
          </div>
          <p>{copy.data.anonymised}</p>
          <p>{copy.data.offensive}</p>
          <h2 className="heading">{copy.data.samplingTitle}</h2>
          {manifest && <p>{copy.data.sampling(manifest.seeds.sample)}</p>}
        </div>
      </section>
      <section className="band band--concrete" aria-labelledby="langid-title">
        <div className="stack">
          <h2 id="langid-title" className="heading">
            {copy.data.langidTitle}
          </h2>
          <p>{copy.data.langidIntro(report.perLanguage[0]?.n ?? 0)}</p>
          <p className="numeric">
            <strong>{copy.data.macro(percent(report.macroAccuracy))}</strong>
          </p>
          <div className="table-wrap" tabIndex={0} role="region" aria-label={copy.data.langidTitle}>
            <table className="table numeric">
              <thead>
                <tr>
                  <th scope="col">{copy.coverage.columns.language}</th>
                  <th scope="col">{copy.data.accuracy}</th>
                  <th scope="col">{copy.data.mistakes}</th>
                </tr>
              </thead>
              <tbody>
                {report.perLanguage.map((row) => {
                  const lang = row.lang as MeasuredLang;
                  const confusion = report.confusion[lang] as Record<string, number>;
                  const mistakes = Object.entries(confusion)
                    .filter(([code]) => code !== lang)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 2)
                    .map(
                      ([code, count]) =>
                        `${code === 'und' ? copy.data.unclear : LANG_NAMES[code as MeasuredLang]} ${count}`,
                    )
                    .join(', ');
                  return (
                    <tr key={lang}>
                      <th scope="row">{LANG_NAMES[lang]}</th>
                      <td>
                        {percent(row.accuracy)} ({row.correct}/{row.n})
                      </td>
                      <td>{mistakes || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
