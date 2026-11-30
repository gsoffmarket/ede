import { useEffect, useState } from 'react';
import { TopBar } from './components/TopBar.tsx';
import { copy } from './copy.ts';
import { ede } from './ede.ts';
import { signIn } from './firebase.ts';
import { usePath } from './router.ts';
import { Inbox } from './routes/Inbox.tsx';
import { NotFound } from './routes/NotFound.tsx';

export function App() {
  const path = usePath();
  const online = useOnline();
  useEffect(() => {
    void ede.refreshDevice();
    // Writes queue until sign-in completes; inference does not wait for it.
    signIn().catch(() => undefined);
  }, []);
  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <TopBar privateMode={false} />
      {!online && <p className="banner offline-banner">{copy.offline}</p>}
      <div id="content">{path === '/' ? <Inbox /> : <NotFound />}</div>
    </>
  );
}

function useOnline(): boolean {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}
