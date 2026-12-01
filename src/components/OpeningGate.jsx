import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Music, Sparkles } from 'lucide-react';
import { EVENT_CONFIG } from '../lib/eventConfig';
import { FloralCorner, GoldWaxSeal } from './FloralElements';

export default function OpeningGate({ isOpen, onOpen }) {
  const [openingAnim, setOpeningAnim] = useState(false);

  function handleClick() {
    if (openingAnim) return;
    setOpeningAnim(true);
    // Callback starts romantic audio right inside user interaction gesture
    onOpen();
  }

  return (
    <AnimatePresence>
      {!isOpen && (
        <motion.div
          key="opening-gate"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#f6f0e6] overflow-hidden select-none"
          style={{ minHeight: '100dvh' }}
        >
          {/* Left & right silk gatefold panels parting gracefully */}
          <motion.div
            animate={openingAnim ? { x: '-100%' } : { x: 0 }}
            transition={{ duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
            className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-br from-[#fcf9f3] via-[#f6efe2] to-[#efe4d0] border-r border-[#c9a84c]/35 shadow-2xl"
          />
          <motion.div
            animate={openingAnim ? { x: '100%' } : { x: 0 }}
            transition={{ duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
            className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-bl from-[#fcf9f3] via-[#f6efe2] to-[#efe4d0] border-l border-[#c9a84c]/35 shadow-2xl"
          />

          {/* Corner floral decorations */}
          <motion.div
            animate={openingAnim ? { opacity: 0, scale: 1.08 } : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="pointer-events-none absolute inset-0"
          >
            <FloralCorner
              position="top-left"
              className="absolute top-0 left-0 w-36 h-36 sm:w-52 sm:h-52 opacity-80"
            />
            <FloralCorner
              position="top-right"
              className="absolute top-0 right-0 w-36 h-36 sm:w-52 sm:h-52 opacity-80"
            />
            <FloralCorner
              position="bottom-left"
              className="absolute bottom-0 left-0 w-36 h-36 sm:w-52 sm:h-52 opacity-80"
            />
            <FloralCorner
              position="bottom-right"
              className="absolute bottom-0 right-0 w-36 h-36 sm:w-52 sm:h-52 opacity-80"
            />
          </motion.div>

          {/* Center luxury sealed invitation card */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={
              openingAnim
                ? { opacity: 0, scale: 1.07, y: -10 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-[90%] max-w-md mx-auto luxury-paper rounded-xl px-6 py-10 sm:px-10 sm:py-12 text-center"
          >
            <p className="font-display text-[11px] sm:text-xs tracking-[0.28em] uppercase text-[#8f6b20] mb-3">
              Invitație la Cununie
            </p>

            <h1 className="font-script text-5xl sm:text-6xl text-gold-shimmer leading-tight py-1">
              {EVENT_CONFIG.coupleNames}
            </h1>

            <p className="font-display text-xs sm:text-sm tracking-[0.28em] text-[#5a4a38] mt-1">
              {EVENT_CONFIG.dateLabel}
            </p>

            <div className="my-6 flex justify-center">
              <button
                type="button"
                onClick={handleClick}
                aria-label="Deschide invitația"
                className="group cursor-pointer rounded-full focus:outline-none animate-pulse-gold transition-transform duration-300 hover:scale-105 active:scale-95"
              >
                <GoldWaxSeal monogram={EVENT_CONFIG.monogram} size={92} />
              </button>
            </div>

            <p className="font-serif italic text-base sm:text-lg text-[#5a4a38] leading-relaxed mb-7 px-2">
              „{EVENT_CONFIG.openingQuote}”
            </p>

            <button
              type="button"
              onClick={handleClick}
              className="btn-gold w-full sm:w-auto px-8 py-3.5 text-xs tracking-[0.2em]"
            >
              <Sparkles className="w-4 h-4" strokeWidth={1.6} />
              <span>Deschide Invitația</span>
            </button>

            <p className="mt-4 flex items-center justify-center gap-1.5 font-sans text-[11px] text-[#8a7560]">
              <Music className="w-3.5 h-3.5 text-[#c9a84c]" strokeWidth={1.6} />
              <span>Muzica romantică va porni la deschidere</span>
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
