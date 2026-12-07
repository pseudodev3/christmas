import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SnowCanvas,
  type SnowDensity,
  type SnowWarmth,
  type SnowWind,
} from './components/SnowCanvas';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { AdventLedger } from './components/AdventLedger';
import { WinterEvening } from './components/WinterEvening';
import { AtmosphereStudio } from './components/AtmosphereStudio';
import { KeepsakeComposer } from './components/KeepsakeComposer';
import { Footer } from './components/Footer';
import { Toast } from './components/Toast';
import type { AdventWish } from './data/wishes';
import { decodeCardFromHash, type HolidayCardData } from './utils/cardCodec';
import { playChimeChord, playChimeNote } from './utils/winterChime';

const DENSITY_CYCLE: SnowDensity[] = ['gentle', 'flurry', 'still'];
const OPENED_STORAGE_KEY = 'maison-hiver-opened-days';

const DEFAULT_DRAFT: HolidayCardData = {
  to: '',
  message: '',
  from: '',
  seal: 'pine',
};

function getCurrentDecemberDay(): number {
  const now = new Date();
  if (now.getMonth() === 11) {
    return Math.min(24, Math.max(1, now.getDate()));
  }
  return 24;
}

function loadOpenedDays(): number[] {
  try {
    const raw = window.localStorage.getItem(OPENED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

export function App() {
  const [snowDensity, setSnowDensity] = useState<SnowDensity>('gentle');
  const [snowWind, setSnowWind] = useState<SnowWind>('calm');
  const [snowWarmth, setSnowWarmth] = useState<SnowWarmth>('candlelit');
  const [gustTrigger, setGustTrigger] = useState(0);
  const [chimeEnabled, setChimeEnabled] = useState(false);

  const [openedDays, setOpenedDays] = useState<number[]>(loadOpenedDays);
  const [draft, setDraft] = useState<HolidayCardData>(DEFAULT_DRAFT);
  const [isSealed, setIsSealed] = useState(false);
  const [linkError, setLinkError] = useState(false);
  const [sharedCardNotice, setSharedCardNotice] = useState<{
    recipient: string;
    sender: string;
  } | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  useEffect(() => {
    const decoded = decodeCardFromHash(window.location.hash);
    if (decoded.status === 'ok') {
      setDraft(decoded.card);
      setIsSealed(true);
      setSharedCardNotice({
        recipient: decoded.card.to,
        sender: decoded.card.from || 'a friend',
      });
    } else if (decoded.status === 'error') {
      setLinkError(true);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const cycleSnow = () => {
    setSnowDensity((prev) => {
      const next = DENSITY_CYCLE[(DENSITY_CYCLE.indexOf(prev) + 1) % DENSITY_CYCLE.length];
      if (next === 'flurry') setGustTrigger((g) => g + 1);
      if (chimeEnabled) playChimeNote(DENSITY_CYCLE.indexOf(next));
      return next;
    });
  };

  const scrollToKeepsake = () => {
    const el = document.getElementById('keepsake');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenDay = (wish: AdventWish) => {
    if (chimeEnabled) playChimeNote(wish.day);
    setOpenedDays((prev) => {
      if (prev.includes(wish.day)) return prev;
      const next = [...prev, wish.day];
      try {
        window.localStorage.setItem(OPENED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage unavailable
      }
      return next;
    });
  };

  const handleLockedNotice = (day: number) => {
    notify(`December ${day} opens on its date, or toggle Preview all dates.`);
  };

  const handleUseWishInCard = (wish: AdventWish) => {
    setDraft((prev) => ({
      ...prev,
      message: wish.blessing,
      seal: wish.seal,
    }));
    setIsSealed(false);
    scrollToKeepsake();
    notify(`Added December ${wish.day} blessing to your holiday card.`);
  };

  const handleTriggerGust = () => {
    setGustTrigger((g) => g + 1);
    if (chimeEnabled) playChimeChord();
  };

  const handleToggleChime = () => {
    setChimeEnabled((prev) => {
      const next = !prev;
      if (next) {
        playChimeChord();
        notify('Soft winter chime enabled.');
      } else {
        notify('Winter chime muted.');
      }
      return next;
    });
  };

  const handleSealed = (card: HolidayCardData) => {
    setIsSealed(true);
    setSharedCardNotice({
      recipient: card.to,
      sender: card.from || 'you',
    });
    setGustTrigger((g) => g + 1);
    if (chimeEnabled) playChimeChord();
    notify('Your holiday card is sealed and ready to share.');
  };

  const handleResetCard = () => {
    setDraft(DEFAULT_DRAFT);
    setIsSealed(false);
    setSharedCardNotice(null);
    if (window.location.hash.startsWith('#card=')) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    notify('Card cleared for a new holiday wish.');
  };

  const currentDecemberDay = getCurrentDecemberDay();

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <SnowCanvas
        density={snowDensity}
        wind={snowWind}
        warmth={snowWarmth}
        gustTrigger={gustTrigger}
      />

      <Navbar snowDensity={snowDensity} onCycleSnow={cycleSnow} />

      <main id="main-content">
        <Hero
          onPrimaryAction={scrollToKeepsake}
          sharedCardNotice={sharedCardNotice}
        />

        <AdventLedger
          currentDecemberDay={currentDecemberDay}
          openedDays={openedDays}
          onOpenDay={handleOpenDay}
          onLockedNotice={handleLockedNotice}
          onUseWishInCard={handleUseWishInCard}
        />

        <WinterEvening />

        <AtmosphereStudio
          density={snowDensity}
          wind={snowWind}
          warmth={snowWarmth}
          chimeEnabled={chimeEnabled}
          onDensityChange={setSnowDensity}
          onWindChange={setSnowWind}
          onWarmthChange={setSnowWarmth}
          onTriggerGust={handleTriggerGust}
          onToggleChime={handleToggleChime}
        />

        <KeepsakeComposer
          draft={draft}
          isSealed={isSealed}
          linkError={linkError}
          onDraftChange={(next) => {
            setDraft(next);
            if (isSealed) setIsSealed(false);
          }}
          onSealed={handleSealed}
          onReset={handleResetCard}
          onNotify={notify}
          onDismissLinkError={() => setLinkError(false)}
        />
      </main>

      <Footer />

      <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />
    </>
  );
}

export default App;
