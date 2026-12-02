import { motion } from 'framer-motion';
import { Clock, GlassWater, HeartHandshake } from 'lucide-react';
import { EVENT_CONFIG } from '../lib/eventConfig';
import { FloralBottom, FloralTop } from './FloralElements';

export default function ScheduleSection() {
  const items = EVENT_CONFIG.schedule || [];

  return (
    <section id="program" className="py-6 sm:py-12 px-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-2xl mx-auto text-center"
      >
        <p className="font-display text-[11px] sm:text-xs tracking-[0.26em] uppercase text-[#8f6b20]">
          Momentele Zilei
        </p>
        <h2 className="font-script text-4xl sm:text-5xl text-[#2c241e] mt-1">
          Programul Evenimentului
        </h2>

        <FloralTop />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 text-center">
          {items.map((item, idx) => {
            const Icon = idx === 0 ? HeartHandshake : GlassWater;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: idx * 0.12 }}
                className="luxury-paper rounded-2xl px-6 py-7 flex flex-col items-center justify-center"
              >
                <span className="inline-flex items-center justify-center w-12 h-12 rounded-full border border-[#c9a84c]/45 bg-[#fffdf9] text-[#8f6b20] shadow-sm mb-3">
                  <Icon className="w-5 h-5" strokeWidth={1.6} />
                </span>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#faf2e1] border border-[#c9a84c]/40 text-[#8f6b20] font-sans text-xs font-semibold tracking-[0.18em] mb-2">
                  <Clock className="w-3.5 h-3.5" strokeWidth={1.7} />
                  <span>ORA {item.time}</span>
                </div>

                <h3 className="font-display text-lg sm:text-xl tracking-wide text-[#2c241e] mt-1">
                  {item.title}
                </h3>

                <p className="font-serif italic text-base text-[#5a4a38] mt-1.5 leading-relaxed max-w-xs">
                  {item.subtitle}
                </p>
              </motion.div>
            );
          })}
        </div>

        <FloralBottom className="mt-7" />
      </motion.div>
    </section>
  );
}
