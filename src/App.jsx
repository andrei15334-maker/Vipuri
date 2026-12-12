import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { getAuthMe, logoutAdmin, recordVisit } from './lib/api';
import { EVENT_CONFIG } from './lib/eventConfig';
import ParticleCanvas from './components/ParticleCanvas';
import TopBar from './components/TopBar';
import OpeningGate from './components/OpeningGate';
import HeroSection from './components/HeroSection';
import ScheduleSection from './components/ScheduleSection';
import CountdownSection from './components/CountdownSection';
import VideoSection from './components/VideoSection';
import GallerySection from './components/GallerySection';
import LocationSection from './components/LocationSection';
import RsvpSection from './components/RsvpSection';
import Footer from './components/Footer';
import LoginModal from './components/LoginModal';

const AdminDashboard = lazy(() => import('./components/AdminDashboard'));

export default function App() {
  const [opened, setOpened] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(null);
  const [forceMuteVideoSignal, setForceMuteVideoSignal] = useState(0);

  const [authUser, setAuthUser] = useState(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);

  const audioRef = useRef(null);
  const visitRecordedRef = useRef(false);

  useEffect(() => {
    // Guard against React StrictMode double-mount so each page load counts once
    if (!visitRecordedRef.current) {
      visitRecordedRef.current = true;
      recordVisit();
    }

    getAuthMe().then((res) => {
      if (res?.authenticated && res?.user) {
        setAuthUser(res.user);
      }
    });
  }, []);

  function startAudio() {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.42;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      setIsPlaying(true);
    }
  }

  function handleOpenInvitation() {
    startAudio();
    setTimeout(() => {
      setOpened(true);
    }, 620);
  }

  function handleToggleMusic() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      // Mute video automatically if guest plays background piano music
      setForceMuteVideoSignal((n) => n + 1);
      audio.volume = 0.42;
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }

  function handleUnmuteVideo() {
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
      setIsPlaying(false);
    }
  }

  function handleLoginSuccess(user) {
    setAuthUser(user);
    setLoginModalOpen(false);
    setDashboardOpen(true);
  }

  async function handleLogout() {
    await logoutAdmin();
    setAuthUser(null);
    setDashboardOpen(false);
  }

  const hideVideoMiniOverlay =
    dashboardOpen || loginModalOpen || activePhotoIndex !== null;

  return (
    <div className="relative min-h-[100dvh] text-[#2c241e] selection:bg-[#f4e6c3] selection:text-[#2c241e]">
      {/* Royalty-free original romantic instrumental audio */}
      <audio
        ref={audioRef}
        src={EVENT_CONFIG.musicUrl}
        loop
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      {/* Subtle white petals & champagne gold sparkles */}
      <ParticleCanvas />

      {/* Top Glassmorphic Bar */}
      <TopBar
        isPlaying={isPlaying}
        onToggleMusic={handleToggleMusic}
        showMusicControl={opened || isPlaying}
        authUser={authUser}
        onOpenLogin={() => setLoginModalOpen(true)}
        onOpenDashboard={(open) => setDashboardOpen(open)}
        onLogout={handleLogout}
        isDashboardOpen={dashboardOpen}
      />

      {/* Gatefold Luxury Envelope Opening */}
      {!dashboardOpen && <OpeningGate isOpen={opened} onOpen={handleOpenInvitation} />}

      {/* Either Private Dashboard or Public Invitation */}
      {dashboardOpen && authUser ? (
        <main className="relative z-10">
          <Suspense
            fallback={
              <div className="min-h-[80dvh] flex items-center justify-center pt-20">
                <Loader2 className="w-8 h-8 animate-spin text-[#97752a]" />
              </div>
            }
          >
            <AdminDashboard
              user={authUser}
              onBackToInvite={() => setDashboardOpen(false)}
              onLogout={handleLogout}
            />
          </Suspense>
        </main>
      ) : (
        <main className="relative z-10">
          <HeroSection onOpenPrincipalPhoto={() => setActivePhotoIndex(0)} />
          <ScheduleSection />
          <CountdownSection />
          <VideoSection
            invitationOpened={opened}
            hideFloatingOverlay={hideVideoMiniOverlay}
            onUnmuteVideo={handleUnmuteVideo}
            forceMuteSignal={forceMuteVideoSignal}
          />
          <GallerySection
            activeIndex={activePhotoIndex}
            onOpenPhoto={(idx) => setActivePhotoIndex(idx)}
            onClosePhoto={() => setActivePhotoIndex(null)}
          />
          <LocationSection />
          <RsvpSection />
          <Footer />
        </main>
      )}

      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onSuccess={handleLoginSuccess}
      />
    </div>
  );
}
