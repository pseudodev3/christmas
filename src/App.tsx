import { useCallback, useEffect, useRef, useState } from 'react';
import { ChristmasLights } from './components/ChristmasLights';
import { FrostOverlay } from './components/FrostOverlay';
import {
  SnowCanvas,
  type SnowDensity,
  type SnowWarmth,
  type SnowWind,
} from './components/SnowCanvas';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { WishTree } from './components/WishTree';
import { AdventLedger } from './components/AdventLedger';
import { AtmosphereStudio } from './components/AtmosphereStudio';
import { KeepsakeComposer } from './components/KeepsakeComposer';
import { Footer } from './components/Footer';
import { Toast } from './components/Toast';
import type { AdventWish } from './data/wishes';
import { decodeCardFromHash, type HolidayCardData } from './utils/cardCodec';
import {
  playBellNote,
  playFestiveArpeggio,
  startMusicBox,
  stopMusicBox,
  switchMusicBoxCarol,
  type CarolId,
} from './utils/musicBox';
import {
  playSnowGustWhoosh,
  startSnowSound,
  stopSnowSound,
  updateSnowSound,
} from './utils/winterSoundscape';

const DENSITY_CYCLE: SnowDensity[] = ['gentle', 'flurry', 'still'];
const OPENED_STORAGE_KEY = 'maison-noel-opened-days';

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
  const [snowWarmth, setSnowWarmth] = useState<SnowWarmth>('crimson-gold');
  const [gustTrigger, setGustTrigger] = useState(0);
  const [cascadePulse, setCascadePulse] = useState(0);

  const [snowSoundOn, setSnowSoundOn] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [carol, setCarol] = useState<CarolId>('silent-night');

  const [openedDays, setOpenedDays] = useState<number[]>(loadOpenedDays);
  const [draft, setDraft] = useState<HolidayCardData>(DEFAULT_DRAFT);
  const [isSealed, setIsSealed] = useState(false);
  const [envelopeClosed, setEnvelopeClosed] = useState(false);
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
      setEnvelopeClosed(true);
      setSharedCardNotice({
        recipient: decoded.card.to,
        sender: decoded.card.from || 'a friend',
      });
    } else if (decoded.status === 'error') {
      setLinkError(true);
    }

    return () => {
      stopMusicBox();
      stopSnowSound();
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const syncTimeOfDay = () => {
      const hour = new Date().getHours();
      document.documentElement.dataset.theme = hour >= 19 || hour < 6 ? 'night' : 'day';
    };
    syncTimeOfDay();
    const clockId = window.setInterval(syncTimeOfDay, 60000);
    return () => window.clearInterval(clockId);
  }, []);

  useEffect(() => {
    updateSnowSound(snowDensity, snowWind);
  }, [snowDensity, snowWind]);

  const fireGust = () => {
    setGustTrigger((g) => g + 1);
    playSnowGustWhoosh();
  };

  const cycleSnow = () => {
    setSnowDensity((prev) => {
      const next = DENSITY_CYCLE[(DENSITY_CYCLE.indexOf(prev) + 1) % DENSITY_CYCLE.length];
      if (next === 'flurry') fireGust();
      return next;
    });
  };

  const toggleSnowSound = () => {
    setSnowSoundOn((prev) => {
      const next = !prev;
      if (next) {
        startSnowSound(snowDensity, snowWind);
        notify('Soft winter snowfall ambience enabled.');
      } else {
        stopSnowSound();
        notify('Snowfall ambience muted.');
      }
      return next;
    });
  };

  const toggleMusic = () => {
    setMusicPlaying((prev) => {
      const next = !prev;
      if (next) {
        startMusicBox(carol);
        notify('Holiday music box playing.');
      } else {
        stopMusicBox();
        notify('Holiday music box paused.');
      }
      return next;
    });
  };

  const handleCarolChange = (nextCarol: CarolId) => {
    setCarol(nextCarol);
    if (musicPlaying) {
      switchMusicBoxCarol(nextCarol);
    } else {
      setMusicPlaying(true);
      startMusicBox(nextCarol);
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleShakeGlobe = () => {
    fireGust();
    if (snowDensity === 'still') setSnowDensity('gentle');
    if (musicPlaying) playFestiveArpeggio();
  };

  const handleStarClick = () => {
    setCascadePulse((p) => p + 1);
    setSnowDensity('flurry');
    fireGust();
    if (musicPlaying) playFestiveArpeggio();
    notify('Lights cascaded into a wave with a fresh snow flurry.');
  };

  const handleOrnamentHung = () => {
    fireGust();
    if (musicPlaying) playFestiveArpeggio();
    notify('Your glass ornament is now glowing on the Christmas tree.');
  };

  const handleOpenDay = (wish: AdventWish) => {
    if (musicPlaying) playBellNote(wish.day);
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
    setEnvelopeClosed(false);
    scrollToSection('keepsake');
    notify(`Added December ${wish.day} wish to your holiday card.`);
  };

  const handleSealed = (card: HolidayCardData) => {
    setIsSealed(true);
    setEnvelopeClosed(true);
    setSharedCardNotice({
      recipient: card.to,
      sender: card.from || 'you',
    });
    fireGust();
    if (musicPlaying) playFestiveArpeggio();
    notify('Your wax-sealed Christmas envelope is ready to share.');
  };

  const handleBreakSeal = () => {
    setEnvelopeClosed(false);
    fireGust();
    if (musicPlaying) playFestiveArpeggio();
  };

  const handleResetCard = () => {
    setDraft(DEFAULT_DRAFT);
    setIsSealed(false);
    setEnvelopeClosed(false);
    setSharedCardNotice(null);
    if (window.location.hash.startsWith('#card=')) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    notify('Card cleared for a new Christmas wish.');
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

      <FrostOverlay density={snowDensity} />

      <ChristmasLights chimeOnBrush={musicPlaying} cascadePulse={cascadePulse} />

      <Navbar
        snowDensity={snowDensity}
        snowSoundOn={snowSoundOn}
        musicPlaying={musicPlaying}
        onCycleSnow={cycleSnow}
        onToggleSnowSound={toggleSnowSound}
        onToggleMusic={toggleMusic}
      />

      <main id="main-content">
        <Hero
          onPrimaryAction={() => scrollToSection('keepsake')}
          onTreeAction={() => scrollToSection('wish-tree')}
          onShakeGlobe={handleShakeGlobe}
          sharedCardNotice={sharedCardNotice}
        />

        <WishTree
          onStarClick={handleStarClick}
          onOrnamentHung={handleOrnamentHung}
          onOrnamentInspect={(idx) => {
            if (musicPlaying) playBellNote(idx);
          }}
        />

        <AdventLedger
          currentDecemberDay={currentDecemberDay}
          openedDays={openedDays}
          onOpenDay={handleOpenDay}
          onLockedNotice={handleLockedNotice}
          onUseWishInCard={handleUseWishInCard}
        />

        <AtmosphereStudio
          density={snowDensity}
          wind={snowWind}
          warmth={snowWarmth}
          snowSoundOn={snowSoundOn}
          musicPlaying={musicPlaying}
          carol={carol}
          onDensityChange={setSnowDensity}
          onWindChange={setSnowWind}
          onWarmthChange={setSnowWarmth}
          onToggleSnowSound={toggleSnowSound}
          onTriggerGust={() => {
            fireGust();
            if (musicPlaying) playFestiveArpeggio();
          }}
          onToggleMusic={toggleMusic}
          onCarolChange={handleCarolChange}
        />

        <KeepsakeComposer
          draft={draft}
          isSealed={isSealed}
          envelopeClosed={envelopeClosed}
          linkError={linkError}
          onDraftChange={(next) => {
            setDraft(next);
            if (isSealed) {
              setIsSealed(false);
              setEnvelopeClosed(false);
            }
          }}
          onSealed={handleSealed}
          onBreakSeal={handleBreakSeal}
          onResealPreview={() => setEnvelopeClosed(true)}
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
