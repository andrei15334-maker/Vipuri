import { motion } from 'framer-motion';
import { ChevronDown, Expand } from 'lucide-react';
import { EVENT_CONFIG } from '../lib/eventConfig';
import { FloralBottom, FloralCorner, FloralTop } from './FloralElements';

export default function HeroSection({ onOpenPrincipalPhoto }) {
  const principalPhoto = EVENT_CONFIG.photos[0];

  return (
    <section
      id="invitatie"
      className="relative pt-20 pb-14 sm:pt-24 sm:pb-20 px-4 overflow-hidden"
    >
      <div className="max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="relative luxury-paper rounded-2xl px-5 py-10 sm:px-10 sm:py-14 text-center overflow-hidden"
        >
          {/* Delicate corner white roses */}
          <FloralCorner
            position="top-left"
            className="pointer-events-none absolute top-0 left-0 w-24 h-24 sm:w-36 sm:h-36 opacity-75"
          />
          <FloralCorner
            position="top-right"
            className="pointer-events-none absolute top-0 right-0 w-24 h-24 sm:w-36 sm:h-36 opacity-75"
          />

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.7 }}
            className="relative z-10 font-display text-[11px] sm:text-xs tracking-[0.26em] uppercase text-[#8f6b20] mb-4"
          >
            Invitație la Cununie
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28, duration: 0.75 }}
            className="relative z-10 font-serif italic text-lg sm:text-2xl text-[#4a3b2c] leading-relaxed max-w-lg mx-auto mb-5"
          >
            „{EVENT_CONFIG.openingQuote}”
          </motion.p>

          <FloralTop />

          {/* Calligraphic Couple Names */}
          <motion.h1
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.42, duration: 0.85 }}
            className="relative z-10 mt-2"
          >
            <span className="block font-script text-[3.3rem] sm:text-[4.6rem] leading-[1.08] text-gold-shimmer drop-shadow-sm">
              {EVENT_CONFIG.coupleNames}
            </span>
            <span className="sr-only">{EVENT_CONFIG.coupleDisplayUppercase}</span>
          </motion.h1>

          {/* Uppercase refined luxury date & venue subtitle */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.7 }}
            className="relative z-10 mt-3 mb-8 space-y-1.5"
          >
            <p className="font-display text-sm sm:text-base tracking-[0.32em] text-[#8f6b20] font-semibold">
              {EVENT_CONFIG.dateLabel}
            </p>
            <p className="font-sans text-[11px] sm:text-xs tracking-[0.16em] uppercase text-[#6e5a47] font-medium">
              17:00 Ceremonia de Cununie • 19:00 Petrecerea
            </p>
            <p className="font-sans text-[11px] sm:text-xs tracking-[0.18em] uppercase text-[#7c6b5a]">
              {EVENT_CONFIG.venue.name} • {EVENT_CONFIG.venue.area}
            </p>
          </motion.div>

          {/* Principal Photo #1 in heirloom champagne-gold arched frame */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65, duration: 0.9 }}
            className="relative z-10 mx-auto max-w-[330px] sm:max-w-[370px]"
          >
            <button
              type="button"
              onClick={onOpenPrincipalPhoto}
              aria-label="Mărește fotografia principală"
              className="group relative block w-full text-left cursor-pointer focus:outline-none"
            >
              {/* Outer champagne-gold double border */}
              <div className="p-2 sm:p-2.5 rounded-t-[190px] rounded-b-xl border border-[#c9a84c]/55 bg-[#fffdf9] shadow-[0_18px_45px_rgba(120,90,34,0.16)]">
                <div className="relative aspect-[9/16] w-full overflow-hidden rounded-t-[182px] rounded-b-lg border border-[#c9a84c]/30 bg-[#efe6d6]">
                  <img
                    src={principalPhoto.src}
                    alt={principalPhoto.alt}
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                    loading="eager"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2c241e]/30 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#fffdf9]/90 px-2.5 py-1 text-[10px] font-sans uppercase tracking-wider text-[#8f6b20] shadow-sm opacity-90 group-hover:opacity-100">
                    <Expand className="w-3 h-3" />
                    <span>Vezi</span>
                  </span>
                </div>
              </div>
            </button>
          </motion.div>

          {/* Closing motto quote */}
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.75 }}
            className="relative z-10 mt-8 font-serif italic text-lg sm:text-xl text-[#4a3b2c] leading-relaxed max-w-lg mx-auto"
          >
            „{EVENT_CONFIG.closingQuote}”
          </motion.p>

          <FloralBottom className="mt-5" />

          <motion.a
            href="#cronometru"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.0, duration: 0.7 }}
            className="inline-flex flex-col items-center gap-1 mt-4 text-[#8f6b20] hover:text-[#6e5114] transition-colors"
            aria-label="Derulează mai jos"
          >
            <span className="font-sans text-[10px] tracking-[0.22em] uppercase">
              Descoperă Detaliile
            </span>
            <ChevronDown className="w-4 h-4 animate-bounce" strokeWidth={1.6} />
          </motion.a>
        </motion.div>
      </div>
    </section>
  );
}
