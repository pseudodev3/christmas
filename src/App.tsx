import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

  // Refs keep memoized callbacks completely stable across form edits
  const musicPlayingRef = useRef(musicPlaying);
  const carolRef = useRef(carol);
  const densityRef = useRef(snowDensity);
  const windRef = useRef(snowWind);

  useEffect(() => {
    musicPlayingRef.current = musicPlaying;
  }, [musicPlaying]);
  useEffect(() => {
    carolRef.current = carol;
  }, [carol]);
  useEffect(() => {
    densityRef.current = snowDensity;
  }, [snowDensity]);
  useEffect(() => {
    windRef.current = snowWind;
  }, [snowWind]);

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
      const isNight = hour >= 19 || hour < 6;
      document.documentElement.dataset.theme = isNight ? 'night' : 'day';
      const meta = document.getElementById('theme-color-meta');
      if (meta) {
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--color-bg').trim();
        if (bg) meta.setAttribute('content', bg);
      }
    };
    syncTimeOfDay();
    const clockId = window.setInterval(syncTimeOfDay, 60000);
    return () => window.clearInterval(clockId);
  }, []);

  useEffect(() => {
    updateSnowSound(snowDensity, snowWind);
  }, [snowDensity, snowWind]);

  const fireGust = useCallback(() => {
    setGustTrigger((g) => g + 1);
    playSnowGustWhoosh();
  }, []);

  const cycleSnow = useCallback(() => {
    setSnowDensity((prev) => {
      const next = DENSITY_CYCLE[(DENSITY_CYCLE.indexOf(prev) + 1) % DENSITY_CYCLE.length];
      if (next === 'flurry') fireGust();
      return next;
    });
  }, [fireGust]);

  const toggleSnowSound = useCallback(() => {
    setSnowSoundOn((prev) => {
      const next = !prev;
      if (next) {
        startSnowSound(densityRef.current, windRef.current);
        notify('Soft winter snowfall ambience enabled.');
      } else {
        stopSnowSound();
        notify('Snowfall ambience muted.');
      }
      return next;
    });
  }, [notify]);

  const toggleMusic = useCallback(() => {
    setMusicPlaying((prev) => {
      const next = !prev;
      if (next) {
        startMusicBox(carolRef.current);
        notify('Holiday music box playing.');
      } else {
        stopMusicBox();
        notify('Holiday music box paused.');
      }
      return next;
    });
  }, [notify]);

  const handleCarolChange = useCallback((nextCarol: CarolId) => {
    setCarol(nextCarol);
    if (musicPlayingRef.current) {
      switchMusicBoxCarol(nextCarol);
    } else {
      setMusicPlaying(true);
      startMusicBox(nextCarol);
    }
  }, []);

  const scrollToKeepsake = useCallback(() => {
    document.getElementById('keepsake')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const scrollToWishTree = useCallback(() => {
    document.getElementById('wish-tree')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleShakeGlobe = useCallback(() => {
    fireGust();
    if (densityRef.current === 'still') setSnowDensity('gentle');
    if (musicPlayingRef.current) playFestiveArpeggio();
  }, [fireGust]);

  const handleStarClick = useCallback(() => {
    setCascadePulse((p) => p + 1);
    setSnowDensity('flurry');
    fireGust();
    if (musicPlayingRef.current) playFestiveArpeggio();
    notify('Lights cascaded into a wave with a fresh snow flurry.');
  }, [fireGust, notify]);

  const handleOrnamentHung = useCallback(() => {
    fireGust();
    if (musicPlayingRef.current) playFestiveArpeggio();
    notify('Your glass ornament is now glowing on the Christmas tree.');
  }, [fireGust, notify]);

  const handleOrnamentInspect = useCallback((idx: number) => {
    if (musicPlayingRef.current) playBellNote(idx);
  }, []);

  const handleOpenDay = useCallback((wish: AdventWish) => {
    if (musicPlayingRef.current) playBellNote(wish.day);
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
  }, []);

  const handleLockedNotice = useCallback(
    (day: number) => {
      notify(`December ${day} opens on its date, or toggle Preview all dates.`);
    },
    [notify]
  );

  const handleUseWishInCard = useCallback(
    (wish: AdventWish) => {
      setDraft((prev) => ({
        ...prev,
        message: wish.blessing,
        seal: wish.seal,
      }));
      setIsSealed(false);
      setEnvelopeClosed(false);
      scrollToKeepsake();
      notify(`Added December ${wish.day} wish to your holiday card.`);
    },
    [notify, scrollToKeepsake]
  );

  const handleStudioGust = useCallback(() => {
    fireGust();
    if (musicPlayingRef.current) playFestiveArpeggio();
  }, [fireGust]);

  const handleDraftChange = useCallback((next: HolidayCardData) => {
    setDraft(next);
    setIsSealed(false);
    setEnvelopeClosed(false);
  }, []);

  const handleSealed = useCallback(
    (card: HolidayCardData) => {
      setIsSealed(true);
      setEnvelopeClosed(true);
      setSharedCardNotice({
        recipient: card.to,
        sender: card.from || 'you',
      });
      fireGust();
      if (musicPlayingRef.current) playFestiveArpeggio();
      notify('Your wax-sealed Christmas envelope is ready to share.');
    },
    [fireGust, notify]
  );

  const handleBreakSeal = useCallback(() => {
    setEnvelopeClosed(false);
    fireGust();
    if (musicPlayingRef.current) playFestiveArpeggio();
  }, [fireGust]);

  const handleResealPreview = useCallback(() => {
    setEnvelopeClosed(true);
  }, []);

  const handleResetCard = useCallback(() => {
    setDraft(DEFAULT_DRAFT);
    setIsSealed(false);
    setEnvelopeClosed(false);
    setSharedCardNotice(null);
    if (window.location.hash.startsWith('#card=')) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    notify('Card cleared for a new Christmas wish.');
  }, [notify]);

  const handleDismissLinkError = useCallback(() => setLinkError(false), []);
  const handleDismissToast = useCallback(() => setToastMessage(null), []);

  const currentDecemberDay = useMemo(() => getCurrentDecemberDay(), []);
  const ledgeVersion = (isSealed ? 1 : 0) + (envelopeClosed ? 2 : 0) + (sharedCardNotice ? 4 : 0);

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
        ledgeVersion={ledgeVersion}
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
          onPrimaryAction={scrollToKeepsake}
          onTreeAction={scrollToWishTree}
          onShakeGlobe={handleShakeGlobe}
          sharedCardNotice={sharedCardNotice}
        />

        <WishTree
          onStarClick={handleStarClick}
          onOrnamentHung={handleOrnamentHung}
          onOrnamentInspect={handleOrnamentInspect}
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
          onTriggerGust={handleStudioGust}
          onToggleMusic={toggleMusic}
          onCarolChange={handleCarolChange}
        />

        <KeepsakeComposer
          draft={draft}
          isSealed={isSealed}
          envelopeClosed={envelopeClosed}
          linkError={linkError}
          onDraftChange={handleDraftChange}
          onSealed={handleSealed}
          onBreakSeal={handleBreakSeal}
          onResealPreview={handleResealPreview}
          onReset={handleResetCard}
          onNotify={notify}
          onDismissLinkError={handleDismissLinkError}
        />
      </main>

      <Footer />

      <Toast message={toastMessage} onDismiss={handleDismissToast} />
    </>
  );
}

export default App;
