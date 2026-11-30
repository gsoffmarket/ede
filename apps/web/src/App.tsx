import type { Privacy } from '@ede/core';
import { useEffect, useState } from 'react';
import { Footer } from './components/Footer.tsx';
import { TopBar } from './components/TopBar.tsx';
import { copy } from './copy.ts';
import { ede, startCoverage } from './ede.ts';
import { signIn } from './firebase.ts';
import { usePath } from './router.ts';
import { Coverage } from './routes/Coverage.tsx';
import { Data } from './routes/Data.tsx';
import { Device } from './routes/Device.tsx';
import { Docs } from './routes/Docs.tsx';
import { Inbox } from './routes/Inbox.tsx';
import { Install } from './routes/Install.tsx';
import { NotFound } from './routes/NotFound.tsx';

export function App() {
  const path = usePath();
  const [privacy, setPrivacy] = useState<Privacy>('default');
  const online = useOnline();
  useEffect(() => {
    void ede.refreshDevice();
    // Writes queue until sign-in completes; inference does not wait for it.
    // Runs are readable only when signed in, so coverage starts after.
    signIn()
      .then(startCoverage)
      .catch(() => undefined);
  }, []);
  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <TopBar privateMode={privacy === 'device_only'} />
      {!online && <p className="banner offline-banner">{copy.offline}</p>}
      <div id="content">{page(path, privacy, setPrivacy)}</div>
      <Footer />
    </>
  );
}

function page(path: string, privacy: Privacy, setPrivacy: (p: Privacy) => void) {
  switch (path) {
    case '/':
      return <Inbox privacy={privacy} onPrivacyChange={setPrivacy} />;
    case '/coverage':
      return <Coverage />;
    case '/install':
      return <Install />;
    case '/docs':
      return <Docs />;
    case '/data':
      return <Data />;
    case '/device':
      return <Device />;
    default:
      return <NotFound />;
  }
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
