import { copy } from '../copy.ts';
import { Marquee } from './Marquee.tsx';
import { GitHubIcon, REPOSITORY_URL } from './GitHubLink.tsx';
import { Link } from './TopBar.tsx';

const DOCS = `${REPOSITORY_URL}/blob/main`;

/** Footer closes every page: languages, links, credits and the licence. */
export function Footer() {
  return (
    <footer className="footer">
      <Marquee tone="sun" />
      <div className="footer__body">
        <div className="footer__brand">
          <img src="/logo-mark.svg" alt="" width="72" height="72" />
          <p className="footer__name">Ede</p>
          <p className="footer__pitch">{copy.footer.pitch}</p>
          <a className="footer__github" href={REPOSITORY_URL}>
            <GitHubIcon />
            {copy.footer.github}
          </a>
        </div>

        <nav className="footer__column" aria-label={copy.footer.productLabel}>
          <h2 className="footer__heading">{copy.footer.productLabel}</h2>
          <ul>
            <li>
              <Link to="/">{copy.nav.inbox}</Link>
            </li>
            <li>
              <Link to="/coverage">{copy.nav.coverage}</Link>
            </li>
            <li>
              <Link to="/install">{copy.nav.install}</Link>
            </li>
            <li>
              <Link to="/docs">{copy.nav.docs}</Link>
            </li>
            <li>
              <Link to="/data">{copy.nav.data}</Link>
            </li>
            <li>
              <Link to="/device">{copy.nav.device}</Link>
            </li>
          </ul>
        </nav>

        <nav className="footer__column" aria-label={copy.footer.projectLabel}>
          <h2 className="footer__heading">{copy.footer.projectLabel}</h2>
          <ul>
            <li>
              <a href={REPOSITORY_URL}>{copy.footer.source}</a>
            </li>
            <li>
              <a href={`${DOCS}/docs/architecture.md`}>{copy.footer.architecture}</a>
            </li>
            <li>
              <a href={`${DOCS}/docs/measuring.md`}>{copy.footer.measuring}</a>
            </li>
            <li>
              <a href={`${DOCS}/SECURITY.md`}>{copy.footer.security}</a>
            </li>
            <li>
              <a href={`${DOCS}/CONTRIBUTING.md`}>{copy.footer.contributing}</a>
            </li>
          </ul>
        </nav>

        <div className="footer__column">
          <h2 className="footer__heading">{copy.footer.dataLabel}</h2>
          <ul>
            <li>
              <a href="https://github.com/afrisenti-semeval/afrisent-semeval-2023">AfriSenti</a>
              <span className="footer__licence"> CC BY 4.0</span>
            </li>
            <li>
              <a href="https://huggingface.co/datasets/cardiffnlp/tweet_sentiment_multilingual">
                Tweet Sentiment Multilingual
              </a>
              <span className="footer__licence"> CC BY 3.0</span>
            </li>
          </ul>
          <h2 className="footer__heading footer__heading--spaced">{copy.footer.builtLabel}</h2>
          <p className="footer__built">{copy.footer.built}</p>
        </div>
      </div>
      <div className="footer__legal">
        <span>{copy.footer.licence}</span>
        <span>{copy.footer.privacy}</span>
        <span>{copy.footer.event}</span>
      </div>
    </footer>
  );
}
