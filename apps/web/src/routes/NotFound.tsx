import { Link } from '../components/TopBar.tsx';
import { copy } from '../copy.ts';

export function NotFound() {
  return (
    <main className="band band--sky">
      <div className="stack">
        <h1 className="heading">{copy.notFound.title}</h1>
        <div className="actions">
          <Link to="/" className="button button--primary">
            {copy.notFound.action}
          </Link>
        </div>
      </div>
    </main>
  );
}
