import { REMOTE_CONFIG_DEFAULTS } from '@ede/core';
import { useState } from 'react';
import example from '../../../../examples/minimal/src/main.ts?raw';
import remoteConfigTemplate from '../../../../remoteconfig.template.json';
import { copy } from '../copy.ts';

const parameters = Object.entries(remoteConfigTemplate.parameters) as [
  keyof typeof REMOTE_CONFIG_DEFAULTS,
  { defaultValue: { value: string }; description: string },
][];

/** Install shows the three steps to add Ede to an app, using the type-checked example. */
export function Install() {
  const [copied, setCopied] = useState(false);
  async function copyCode() {
    await navigator.clipboard.writeText(example);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <main>
      <section className="band band--sky">
        <div className="stack">
          <h1 className="display display--page">{copy.install.title}</h1>
        </div>
      </section>
      <section className="band band--paper">
        <ol className="steps">
          <li className="card stack stack--tight">
            <h2 className="subheading">1. {copy.install.step1}</h2>
            <p>{copy.install.step1Body}</p>
          </li>
          <li className="card stack stack--tight">
            <h2 className="subheading">2. {copy.install.step2}</h2>
            <p>{copy.install.step2Body}</p>
            <pre className="code" tabIndex={0}>
              <code>{example}</code>
            </pre>
            <div className="actions">
              <button className="button" onClick={() => void copyCode()}>
                {copy.install.copyCode}
              </button>
              <span role="status">{copied ? copy.install.copied : ''}</span>
            </div>
          </li>
          <li className="card stack stack--tight">
            <h2 className="subheading">3. {copy.install.step3}</h2>
            <p>{copy.install.step3Body}</p>
          </li>
        </ol>
      </section>
      <section className="band band--concrete" aria-labelledby="config-title">
        <div className="stack">
          <h2 id="config-title" className="heading">
            {copy.install.configTitle}
          </h2>
          <div
            className="table-wrap"
            tabIndex={0}
            role="region"
            aria-label={copy.install.configTitle}
          >
            <table className="table table--wrap table--stack">
              <thead>
                <tr>
                  <th scope="col">{copy.install.parameter}</th>
                  <th scope="col">{copy.install.defaultValue}</th>
                  <th scope="col">{copy.install.meaning}</th>
                </tr>
              </thead>
              <tbody>
                {parameters.map(([name, parameter]) => (
                  <tr key={name}>
                    <th scope="row">
                      <code>{name}</code>
                    </th>
                    <td className="numeric" data-label={copy.install.defaultValue}>
                      {parameter.defaultValue.value || '—'}
                    </td>
                    <td data-label={copy.install.meaning}>{parameter.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
