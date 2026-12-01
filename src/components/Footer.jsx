import { EVENT_CONFIG } from '../lib/eventConfig';
import { WhiteRose } from './FloralElements';

export default function Footer() {
  return (
    <footer className="py-12 px-4 text-center border-t border-[#c9a84c]/20 bg-[#f7f1e7]/60">
      <div className="max-w-xl mx-auto flex flex-col items-center gap-2">
        <WhiteRose size={48} />
        <p className="font-script text-4xl text-[#8f6b20]">{EVENT_CONFIG.coupleNames}</p>
        <p className="font-display text-xs tracking-[0.26em] text-[#5a4a38]">
          {EVENT_CONFIG.dateLabel} • {EVENT_CONFIG.venue.area}
        </p>
        <p className="mt-2 font-serif italic text-sm text-[#7c6b5a]">
          Cu dragoste și recunoștință pentru familia și prietenii noștri
        </p>
      </div>
    </footer>
  );
}
