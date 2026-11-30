import { DEFAULT_THRESHOLDS } from '@ede/core';
import { REPOSITORY_URL } from '../components/GitHubLink.tsx';
import { Link } from '../components/TopBar.tsx';
import { copy } from '../copy.ts';

const d = copy.docs;

const SECTIONS = [
  ['routing', d.routingTitle],
  ['bar', d.barTitle],
  ['api', d.apiTitle],
  ['measuring', d.measureTitle],
  ['feature', d.featureTitle],
  ['errors', d.errorsTitle],
  ['more', d.moreTitle],
] as const;

/** Docs is the reference for how Ede routes, measures and is called. */
export function Docs() {
  const { minLower, maxGap, minN } = DEFAULT_THRESHOLDS;
  return (
    <main>
      <section className="band band--sky">
        <div className="stack">
          <h1 className="display display--page">{d.title}</h1>
          <p className="subheading hero__subline">
            {d.intro} <Link to="/install">{copy.nav.install}</Link>.
          </p>
        </div>
      </section>
      <section className="band band--paper">
        <div className="docs">
          <nav className="docs__toc" aria-label={d.toc}>
            <p className="label">{d.toc}</p>
            <ul>
              {SECTIONS.map(([id, title]) => (
                <li key={id}>
                  <a href={`#${id}`}>{title}</a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="docs__body">
            <section id="routing" className="stack" aria-labelledby="routing-title">
              <h2 id="routing-title" className="heading">
                {d.routingTitle}
              </h2>
              <p>{d.routingIntro}</p>
              <Table
                label={d.routingTitle}
                head={[d.condition, d.route, d.reason]}
                rows={d.rules}
                codeColumn={2}
              />
            </section>

            <section id="bar" className="stack" aria-labelledby="bar-title">
              <h2 id="bar-title" className="heading">
                {d.barTitle}
              </h2>
              <p>{d.bar(minLower.toFixed(2), String(Math.round(maxGap * 100)), minN)}</p>
              <p>{d.barConfig}</p>
            </section>

            <section id="api" className="stack" aria-labelledby="api-title">
              <h2 id="api-title" className="heading">
                {d.apiTitle}
              </h2>
              <p>{d.apiIntro}</p>
              <dl className="docs__api">
                {d.api.map(([signature, body]) => (
                  <div key={signature}>
                    <dt>
                      <code>{signature}</code>
                    </dt>
                    <dd>{body}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section id="measuring" className="stack" aria-labelledby="measuring-title">
              <h2 id="measuring-title" className="heading">
                {d.measureTitle}
              </h2>
              <ul className="list stack stack--tight">
                {d.measure.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>

            <section id="feature" className="stack" aria-labelledby="feature-title">
              <h2 id="feature-title" className="heading">
                {d.featureTitle}
              </h2>
              <p>{d.featureIntro}</p>
              <Table
                label={d.featureTitle}
                head={[d.field, d.purpose]}
                rows={d.feature}
                codeColumn={0}
              />
            </section>

            <section id="errors" className="stack" aria-labelledby="errors-title">
              <h2 id="errors-title" className="heading">
                {d.errorsTitle}
              </h2>
              <Table
                label={d.errorsTitle}
                head={[d.code, d.meaning]}
                rows={d.errors}
                codeColumn={0}
              />
            </section>

            <section id="more" className="stack" aria-labelledby="more-title">
              <h2 id="more-title" className="heading">
                {d.moreTitle}
              </h2>
              <ul className="list stack stack--tight">
                {d.more.map(([title, path]) => (
                  <li key={path}>
                    <a href={`${REPOSITORY_URL}/blob/main/${path}`}>{title}</a>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </section>
    </main>
  );
}

/** Table renders a docs table; on phones each row stacks under its labels. */
function Table({
  label,
  head,
  rows,
  codeColumn,
}: {
  label: string;
  head: readonly string[];
  rows: readonly (readonly string[])[];
  codeColumn: number;
}) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label={label}>
      <table className="table table--wrap table--stack">
        <thead>
          <tr>
            {head.map((title) => (
              <th key={title} scope="col">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join('|')}>
              {row.map((cell, column) =>
                column === 0 ? (
                  <th key={column} scope="row">
                    {column === codeColumn ? <code>{cell}</code> : cell}
                  </th>
                ) : (
                  <td key={column} data-label={head[column]}>
                    {column === codeColumn ? <code>{cell}</code> : cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
