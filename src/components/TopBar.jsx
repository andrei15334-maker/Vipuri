import { Lock, LogOut, Music, Pause, ShieldCheck } from 'lucide-react';
import { EVENT_CONFIG } from '../lib/eventConfig';

export default function TopBar({
  isPlaying,
  onToggleMusic,
  showMusicControl,
  authUser,
  onOpenLogin,
  onOpenDashboard,
  onLogout,
  isDashboardOpen,
}) {
  return (
    <header
      className="fixed top-0 inset-x-0 z-40 border-b border-[#c9a84c]/20 bg-[#fbf8f3]/85 backdrop-blur-md"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
        <a
          href="#invitatie"
          onClick={(e) => {
            if (isDashboardOpen) {
              e.preventDefault();
              onOpenDashboard(false);
            }
          }}
          className="flex items-center gap-2 text-[#8f6b20] hover:text-[#6e5114] transition-colors"
        >
          <span className="font-script text-2xl leading-none tracking-wide">
            {EVENT_CONFIG.monogram}
          </span>
          <span className="hidden sm:inline font-display text-[11px] tracking-[0.22em] uppercase text-[#6e5a47]">
            {EVENT_CONFIG.dateLabel}
          </span>
        </a>

        <div className="flex items-center gap-2">
          {showMusicControl && (
            <button
              type="button"
              onClick={onToggleMusic}
              aria-label={isPlaying ? 'Oprește muzica' : 'Pornește muzica'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#c9a84c]/45 bg-[#fffdf9]/90 text-[#8f6b20] hover:bg-[#f6edd9] transition-all text-[11px] font-sans font-medium tracking-wider uppercase cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" strokeWidth={1.7} />
                  <span className="hidden xs:inline">Muzică</span>
                  <span className="flex items-end gap-[2px] h-3" aria-hidden="true">
                    <span className="w-[2px] h-2 bg-[#c9a84c] animate-pulse rounded-full" />
                    <span className="w-[2px] h-3 bg-[#97752a] animate-pulse rounded-full" />
                    <span className="w-[2px] h-1.5 bg-[#c9a84c] animate-pulse rounded-full" />
                  </span>
                </>
              ) : (
                <>
                  <Music className="w-3.5 h-3.5" strokeWidth={1.7} />
                  <span>Redă</span>
                </>
              )}
            </button>
          )}

          {authUser ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenDashboard(!isDashboardOpen)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#97752a] to-[#c9a84c] text-[#fffdf9] text-[10px] sm:text-[11px] font-sans font-semibold tracking-[0.14em] uppercase shadow-sm cursor-pointer hover:brightness-105"
              >
                <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span>{isDashboardOpen ? 'Invitație' : 'Panou Miri'}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                title="Deconectare"
                aria-label="Deconectare"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-[#c9a84c]/35 bg-[#fffdf9]/90 text-[#7c6b5a] hover:text-[#2c241e] hover:border-[#c9a84c] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#c9a84c]/35 bg-[#fffdf9]/85 text-[#7c6b5a] hover:text-[#8f6b20] hover:border-[#c9a84c] transition-all text-[10px] sm:text-[11px] font-sans font-medium tracking-[0.16em] uppercase cursor-pointer"
            >
              <Lock className="w-3 h-3" strokeWidth={1.6} />
              <span>LOGIN</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
