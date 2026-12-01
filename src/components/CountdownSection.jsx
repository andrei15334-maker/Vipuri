import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { EVENT_CONFIG } from '../lib/eventConfig';
import { FloralBottom, FloralTop } from './FloralElements';

function calculateTimeLeft(targetIso) {
  const targetMs = new Date(targetIso).getTime();
  const diff = Math.max(0, targetMs - Date.now());

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { days, hours, minutes, seconds, completed: diff === 0 };
}

function CountdownUnit({ value, label, pad = 2 }) {
  const formatted = String(value).padStart(pad, '0');
  return (
    <div className="luxury-paper rounded-xl px-2 py-4 sm:px-4 sm:py-6 flex flex-col items-center justify-center">
      <div className="h-10 sm:h-14 flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={formatted}
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -12, opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="font-display text-2xl sm:text-4xl md:text-5xl text-[#8f6b20] font-normal tabular-nums tracking-wide"
          >
            {formatted}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-1.5 font-sans text-[10px] sm:text-xs tracking-[0.18em] uppercase text-[#6e5a47] font-medium">
        {label}
      </span>
    </div>
  );
}

export default function CountdownSection() {
  const [timeLeft, setTimeLeft] = useState(() => calculateTimeLeft(EVENT_CONFIG.targetIsoDate));

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(EVENT_CONFIG.targetIsoDate));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section id="cronometru" className="py-10 sm:py-16 px-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-2xl mx-auto text-center"
      >
        <p className="font-display text-[11px] sm:text-xs tracking-[0.26em] uppercase text-[#8f6b20]">
          Numărăm Clipele Până La
        </p>
        <h2 className="font-script text-4xl sm:text-5xl text-[#2c241e] mt-1">
          Ziua Cununiei Noastre
        </h2>
        <p className="font-sans text-xs tracking-[0.2em] uppercase text-[#7c6b5a] mt-1">
          {EVENT_CONFIG.dateSubtitle}
        </p>

        <FloralTop />

        {timeLeft.completed ? (
          <div className="luxury-paper rounded-xl p-6 mt-6">
            <p className="font-serif italic text-xl text-[#8f6b20]">
              Astăzi este ziua cea mare! Ne vedem cu drag la cununie!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2.5 sm:gap-4 mt-6">
            <CountdownUnit value={timeLeft.days} label="Zile" pad={1} />
            <CountdownUnit value={timeLeft.hours} label="Ore" pad={2} />
            <CountdownUnit value={timeLeft.minutes} label="Minute" pad={2} />
            <CountdownUnit value={timeLeft.seconds} label="Secunde" pad={2} />
          </div>
        )}

        <FloralBottom className="mt-7" />
      </motion.div>
    </section>
  );
}
