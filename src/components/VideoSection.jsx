import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Film,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { EVENT_CONFIG } from '../lib/eventConfig';
import { FloralBottom, FloralTop } from './FloralElements';

export default function VideoSection({
  invitationOpened,
  hideFloatingOverlay,
  onUnmuteVideo,
  forceMuteSignal,
}) {
  const sectionRef = useRef(null);
  const inlineVideoRef = useRef(null);
  const miniVideoRef = useRef(null);
  const savedTimeRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [inSectionView, setInSectionView] = useState(false);
  const [forceMini, setForceMini] = useState(false);
  const [miniDismissed, setMiniDismissed] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);

  // Sync mute if guest explicitly presses Play on background piano music
  useEffect(() => {
    if (forceMuteSignal > 0) {
      setIsMuted(true);
    }
  }, [forceMuteSignal]);

  // Hide floating mini-player while typing on mobile so keyboard/inputs are never covered
  useEffect(() => {
    function onFocusIn(e) {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        setInputFocused(true);
      }
    }
    function onFocusOut() {
      setInputFocused(false);
    }
    window.addEventListener('focusin', onFocusIn);
    window.addEventListener('focusout', onFocusOut);
    return () => {
      window.removeEventListener('focusin', onFocusIn);
      window.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  // Watch whether the full Video section is visible on screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInSectionView(entry.isIntersecting);
        if (entry.isIntersecting) {
          setForceMini(false);
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const showFloatingMini =
    invitationOpened &&
    !hideFloatingOverlay &&
    !inputFocused &&
    !miniDismissed &&
    (forceMini || !inSectionView);

  const activeMode = showFloatingMini ? 'mini' : 'inline';

  // Sync video element time, mute, and play/pause cleanly across inline <-> mini switches
  useEffect(() => {
    if (!invitationOpened) return;
    const activeEl = activeMode === 'mini' ? miniVideoRef.current : inlineVideoRef.current;
    const inactiveEl = activeMode === 'mini' ? inlineVideoRef.current : miniVideoRef.current;

    if (inactiveEl && !inactiveEl.paused) {
      savedTimeRef.current = inactiveEl.currentTime || savedTimeRef.current;
      inactiveEl.pause();
    } else if (inactiveEl && inactiveEl.currentTime > 0) {
      savedTimeRef.current = inactiveEl.currentTime;
    }

    if (!activeEl) return;
    activeEl.muted = isMuted;
    if (
      savedTimeRef.current > 0 &&
      Math.abs((activeEl.currentTime || 0) - savedTimeRef.current) > 0.4
    ) {
      try {
        activeEl.currentTime = savedTimeRef.current;
      } catch {
        /* ignore seek before metadata ready */
      }
    }

    if (isPlaying) {
      activeEl.play().catch(() => {
        /* fallback if browser restricts unmuted autoplay */
        if (!isMuted) {
          activeEl.muted = true;
          setIsMuted(true);
          activeEl.play().catch(() => {});
        }
      });
    } else {
      activeEl.pause();
    }
  }, [invitationOpened, activeMode, isPlaying, isMuted]);

  function handleTimeUpdate(e) {
    savedTimeRef.current = e.currentTarget.currentTime;
  }

  function handleTogglePlay() {
    setIsPlaying((prev) => !prev);
  }

  function handleToggleMute() {
    setIsMuted((prev) => {
      const nextMuted = !prev;
      if (!nextMuted && onUnmuteVideo) {
        onUnmuteVideo();
      }
      return nextMuted;
    });
  }

  function handleMinimize() {
    setMiniDismissed(false);
    setForceMini(true);
  }

  function handleMaximize() {
    setForceMini(false);
    setMiniDismissed(false);
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  return (
    <>
      {/* Full Inline Video Section */}
      <section ref={sectionRef} id="video" className="py-10 sm:py-16 px-4">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.75 }}
          className="max-w-2xl mx-auto text-center"
        >
          <p className="font-display text-[11px] sm:text-xs tracking-[0.26em] uppercase text-[#8f6b20]">
            Povestea Noastră în Mișcare
          </p>
          <h2 className="font-script text-4xl sm:text-5xl text-[#2c241e] mt-1">
            Filmul Nostru
          </h2>
          <p className="font-serif italic text-base sm:text-lg text-[#5a4a38] max-w-md mx-auto mt-2">
            Un scurt moment video din povestea noastră — îl poți urmări aici sau minimalizat în colț în timp ce răsfoiești invitația
          </p>

          <FloralTop />

          <div className="mt-6 mx-auto max-w-[330px] sm:max-w-[360px] luxury-paper rounded-2xl p-2.5 sm:p-3">
            <div className="relative aspect-[9/16] w-full overflow-hidden rounded-xl border border-[#c9a84c]/40 bg-[#1a1510]">
              <video
                ref={inlineVideoRef}
                src={EVENT_CONFIG.videoUrl}
                poster="/photos/01-principala.jpg?v=3"
                playsInline
                loop
                muted={isMuted}
                preload="metadata"
                onTimeUpdate={handleTimeUpdate}
                onClick={handleTogglePlay}
                className="w-full h-full object-cover cursor-pointer"
              />

              {/* Sleek Overlay Controls */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1a1510]/85 via-[#1a1510]/35 to-transparent px-3 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Pauză video' : 'Redă video'}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#fffdf9]/90 text-[#8f6b20] hover:bg-white shadow-sm cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={isMuted ? 'Pornește sunetul video' : 'Dezactivează sunetul video'}
                    className="inline-flex items-center gap-1.5 px-3 h-9 rounded-full bg-[#fffdf9]/90 text-[#5a4a38] hover:bg-white text-[11px] font-sans font-medium shadow-sm cursor-pointer"
                  >
                    {isMuted ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5 text-[#8f6b20]" />
                        <span>Sunet oprit</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5 text-[#8f6b20]" />
                        <span>Sunet pornit</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleMinimize}
                  title="Minimalizează în colț ca pe YouTube"
                  aria-label="Minimalizează video"
                  className="inline-flex items-center gap-1 px-2.5 h-9 rounded-full bg-[#1a1510]/70 border border-[#e5ca7e]/45 text-[#f5ead6] hover:bg-[#c9a84c] hover:text-[#1a1510] text-[10px] font-sans uppercase tracking-wider cursor-pointer transition-colors"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Mini</span>
                </button>
              </div>
            </div>
          </div>

          <FloralBottom className="mt-7" />
        </motion.div>
      </section>

      {/* Floating YouTube-style Picture-in-Picture Mini-Player */}
      <AnimatePresence>
        {showFloatingMini && (
          <motion.div
            key="video-mini-player"
            initial={{ opacity: 0, y: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-4 right-3 sm:bottom-5 sm:right-5 z-40 w-[154px] sm:w-[198px] md:w-[228px] rounded-xl p-1.5 bg-[#fffdf9]/95 border border-[#c9a84c]/75 shadow-[0_16px_42px_rgba(44,36,30,0.36)]"
            style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div className="relative aspect-[9/16] w-full overflow-hidden rounded-lg bg-[#1a1510]">
              <video
                ref={miniVideoRef}
                src={EVENT_CONFIG.videoUrl}
                poster="/photos/01-principala.jpg?v=3"
                playsInline
                loop
                muted={isMuted}
                preload="metadata"
                onTimeUpdate={handleTimeUpdate}
                onClick={handleTogglePlay}
                className="w-full h-full object-cover cursor-pointer"
              />

              {/* Top bar: Expand & Close */}
              <div className="absolute top-2 inset-x-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleMaximize}
                  aria-label="Mărește video"
                  title="Vezi video mare"
                  className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#1a1510]/70 text-[#f5ead6] hover:bg-[#c9a84c] hover:text-[#1a1510] cursor-pointer transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMiniDismissed(true)}
                  aria-label="Închide mini-playerul"
                  title="Închide"
                  className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#1a1510]/70 text-[#f5ead6] hover:bg-[#9e3326] cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Bottom bar: Play/Pause & Mute */}
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-[#1a1510]/90 via-[#1a1510]/45 to-transparent px-2 py-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={isPlaying ? 'Pauză video' : 'Redă video'}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#fffdf9]/90 text-[#8f6b20] cursor-pointer shadow-sm"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={isMuted ? 'Pornește sunetul video' : 'Oprește sunetul video'}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#fffdf9]/90 text-[#5a4a38] cursor-pointer shadow-sm"
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4 text-[#8f6b20]" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#8f6b20]" />
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Discreet restore pill if guest closed mini-player */}
      {invitationOpened && miniDismissed && !hideFloatingOverlay && !inputFocused && !inSectionView && (
        <button
          type="button"
          onClick={() => {
            setMiniDismissed(false);
            setForceMini(true);
          }}
          aria-label="Redeschide fereastra video"
          className="fixed bottom-4 right-3 sm:bottom-5 sm:right-5 z-40 inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-[#c9a84c]/55 bg-[#fffdf9]/95 text-[#8f6b20] shadow-md text-[11px] font-sans font-semibold uppercase tracking-wider cursor-pointer hover:bg-[#faf2e1]"
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          <Film className="w-3.5 h-3.5" />
          <span>Video</span>
        </button>
      )}
    </>
  );
}
