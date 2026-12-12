import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { EVENT_CONFIG } from '../lib/eventConfig';
import { FloralBottom, FloralTop } from './FloralElements';

export default function GallerySection({ activeIndex, onOpenPhoto, onClosePhoto }) {
  const photos = EVENT_CONFIG.photos;
  const touchStartX = useRef(null);

  const isLightboxOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < photos.length;

  function goPrev(e) {
    if (e) e.stopPropagation();
    onOpenPhoto((activeIndex - 1 + photos.length) % photos.length);
  }

  function goNext(e) {
    if (e) e.stopPropagation();
    onOpenPhoto((activeIndex + 1) % photos.length);
  }

  useEffect(() => {
    if (!isLightboxOpen) return;

    function handleKey(e) {
      if (e.key === 'Escape') onClosePhoto();
      if (e.key === 'ArrowLeft') onOpenPhoto((activeIndex - 1 + photos.length) % photos.length);
      if (e.key === 'ArrowRight') onOpenPhoto((activeIndex + 1) % photos.length);
    }

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [isLightboxOpen, activeIndex, photos.length, onClosePhoto, onOpenPhoto]);

  function handleTouchStart(e) {
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e) {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 45) {
      if (dx > 0) goPrev();
      else goNext();
    }
  }

  return (
    <section id="galerie" className="py-10 sm:py-16 px-4">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.75 }}
          className="text-center mb-8"
        >
          <p className="font-display text-[11px] sm:text-xs tracking-[0.26em] uppercase text-[#8f6b20]">
            Povestea Noastră în Imagini
          </p>
          <h2 className="font-script text-4xl sm:text-5xl text-[#2c241e] mt-1">
            Fotografiile Noastre
          </h2>
          <p className="font-serif italic text-base sm:text-lg text-[#5a4a38] max-w-md mx-auto mt-2">
            Apasă pe orice fotografie pentru a o admira la dimensiune completă
          </p>
          <FloralTop />
        </motion.div>

        {/* Portrait-preserving grid (matches 9:16 images so nothing is distorted or awkwardly cropped) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5">
          {photos.map((photo, idx) => (
            <motion.button
              key={photo.id}
              type="button"
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.6, delay: Math.min(idx * 0.05, 0.3) }}
              onClick={() => onOpenPhoto(idx)}
              aria-label={`Deschide ${photo.alt}`}
              className={`group relative text-left cursor-pointer focus:outline-none ${
                idx === 0
                  ? 'col-span-2 sm:col-span-3 max-w-[320px] mx-auto w-full'
                  : idx === photos.length - 1
                    ? 'col-span-2 sm:col-span-1 max-w-[320px] sm:max-w-none mx-auto w-full'
                    : ''
              }`}
            >
              <div className="p-1.5 sm:p-2 rounded-xl border border-[#c9a84c]/45 bg-[#fffdf9] shadow-[0_10px_28px_rgba(120,90,34,0.1)] group-hover:shadow-[0_14px_34px_rgba(154,122,47,0.22)] transition-all duration-300">
                <div className="relative aspect-[9/16] w-full overflow-hidden rounded-lg border border-[#c9a84c]/25 bg-[#efe6d6]">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    loading={idx < 3 ? 'eager' : 'lazy'}
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2c241e]/35 via-transparent to-transparent opacity-40 group-hover:opacity-65 transition-opacity" />

                  {photo.isPrincipal && (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-[#fffdf9]/90 px-2.5 py-0.5 text-[9px] font-sans font-semibold uppercase tracking-[0.16em] text-[#8f6b20] border border-[#c9a84c]/35 shadow-sm">
                      Principală
                    </span>
                  )}

                  <span className="absolute bottom-2.5 right-2.5 inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#fffdf9]/85 text-[#8f6b20] opacity-85 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shadow-sm">
                    <Expand className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </motion.button>
          ))}
        </div>

        <FloralBottom className="mt-9" />
      </div>

      {/* Full-Screen Luxury Lightbox */}
      <AnimatePresence>
        {isLightboxOpen && (
          <motion.div
            key="lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClosePhoto}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="fixed inset-0 z-50 bg-[#1a1510]/94 backdrop-blur-sm flex flex-col items-center justify-center p-3 sm:p-6 select-none"
            style={{ minHeight: '100dvh' }}
          >
            {/* Top controls */}
            <div
              className="w-full max-w-4xl flex items-center justify-between text-[#f5ead6] mb-3 px-1"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="font-sans text-xs tracking-[0.2em] uppercase text-[#e5ca7e]">
                {activeIndex + 1} / {photos.length}
              </span>
              <button
                type="button"
                onClick={onClosePhoto}
                aria-label="Închide galeria"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#c9a84c]/40 bg-[#2c241e]/80 text-[#f5ead6] hover:bg-[#c9a84c] hover:text-[#1a1510] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Main uncropped image + arrows */}
            <div
              className="relative flex-1 w-full max-w-4xl flex items-center justify-center min-h-0"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={goPrev}
                aria-label="Fotografia anterioară"
                className="absolute left-1 sm:left-3 z-10 inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-[#c9a84c]/45 bg-[#1f1914]/75 text-[#f5ead6] hover:bg-[#c9a84c] hover:text-[#1a1510] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <motion.img
                key={photos[activeIndex].src}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                src={photos[activeIndex].src}
                alt={photos[activeIndex].alt}
                className="max-h-[76dvh] max-w-full w-auto object-contain rounded-lg border border-[#c9a84c]/55 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
              />

              <button
                type="button"
                onClick={goNext}
                aria-label="Fotografia următoare"
                className="absolute right-1 sm:right-3 z-10 inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-[#c9a84c]/45 bg-[#1f1914]/75 text-[#f5ead6] hover:bg-[#c9a84c] hover:text-[#1a1510] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Caption + dot navigation */}
            <div
              className="mt-3 text-center max-w-lg px-2"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="font-serif italic text-base sm:text-lg text-[#f7eedc]">
                {photos[activeIndex].caption}
              </p>
              <div className="flex items-center justify-center gap-1.5 mt-3">
                {photos.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onOpenPhoto(i)}
                    aria-label={`Afișează fotografia ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      i === activeIndex
                        ? 'w-6 bg-[#e5ca7e]'
                        : 'w-1.5 bg-[#f5ead6]/35 hover:bg-[#f5ead6]/65'
                    }`}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
