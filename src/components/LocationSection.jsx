import { motion } from 'framer-motion';
import { MapPin, Navigation } from 'lucide-react';
import { EVENT_CONFIG } from '../lib/eventConfig';
import { FloralBottom, FloralCorner, FloralTop } from './FloralElements';

export default function LocationSection() {
  const { venue } = EVENT_CONFIG;

  return (
    <section id="locatie" className="py-10 sm:py-16 px-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.75 }}
        className="max-w-2xl mx-auto"
      >
        <div className="relative luxury-paper rounded-2xl px-5 py-9 sm:px-9 sm:py-12 text-center overflow-hidden">
          <FloralCorner
            position="top-right"
            className="pointer-events-none absolute top-0 right-0 w-24 h-24 sm:w-32 sm:h-32 opacity-65"
          />

          <p className="font-display text-[11px] sm:text-xs tracking-[0.26em] uppercase text-[#8f6b20]">
            Locația Evenimentului
          </p>

          <h2 className="font-script text-4xl sm:text-5xl text-[#2c241e] mt-1">
            Unde Sărbătorim
          </h2>

          <FloralTop />

          <div className="mt-4 space-y-1.5">
            <div className="inline-flex items-center justify-center gap-2 text-[#8f6b20]">
              <MapPin className="w-5 h-5 shrink-0" strokeWidth={1.6} />
              <h3 className="font-display text-lg sm:text-2xl tracking-wide text-[#2c241e]">
                {venue.name}
              </h3>
            </div>
            <p className="font-serif text-xl text-[#5a4a38]">{venue.area}</p>
            <p className="font-sans text-xs text-[#7c6b5a]">{venue.address}</p>
            <p className="pt-1 font-sans text-xs tracking-[0.12em] uppercase text-[#8f6b20] font-medium">
              29 Mai 2027 • 17:00 Ceremonia • 19:00 Petrecerea
            </p>
          </div>

          {/* Interactive Google Maps */}
          <div className="mt-7 p-1.5 rounded-xl border border-[#c9a84c]/45 bg-[#fffdf9] shadow-md">
            <div className="aspect-[4/3] sm:aspect-[16/10] w-full rounded-lg overflow-hidden bg-[#efe6d6]">
              <iframe
                title="Harta locației The President – Salon Florenza, Lacul Tei"
                src={venue.mapsEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>

          <div className="mt-7">
            <a
              href={venue.mapsNavigationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold w-full sm:w-auto px-8 py-3.5"
            >
              <Navigation className="w-4 h-4" strokeWidth={1.7} />
              <span>Vezi locația</span>
            </a>
          </div>

          <FloralBottom className="mt-6" />
        </div>
      </motion.div>
    </section>
  );
}
