import { motion } from 'framer-motion';
import { SMOOTH_SPRING } from '../../components/motion';
import { PegawaiScreen } from '../../types';

interface MobileBottomNavProps {
  activeScreen: PegawaiScreen;
  onNavigate: (screen: PegawaiScreen) => void;
}

export function MobileBottomNav({ activeScreen, onNavigate }: MobileBottomNavProps) {
  const items: Array<{ id: PegawaiScreen; label: string; icon: string }> = [
    { id: 'scanner', label: 'Scan QR', icon: 'qr_code_scanner' },
    { id: 'riwayat', label: 'Riwayat', icon: 'history' },
    { id: 'profil', label: 'Profil', icon: 'person' },
  ];

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-light-surface-container-lowest/95 backdrop-blur-md border-t border-light-outline-variant px-gutter-lg py-gutter-sm z-20"
    >
      <div className="grid grid-cols-3 gap-gutter-sm">
        {items.map((item) => {
          const isActive = activeScreen === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-gutter-xs py-gutter-xs min-h-[44px] rounded-lg transition-colors duration-150 ${
                isActive
                  ? 'text-light-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-bottom-nav-active"
                  transition={SMOOTH_SPRING}
                  className="absolute inset-x-2 inset-y-0.5 rounded-lg bg-light-surface-container z-0"
                />
              )}
              <span
                className={`relative z-10 material-symbols-outlined text-headline-sm ${
                  isActive ? 'material-symbols-filled' : ''
                }`}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span className="relative z-10 font-body text-label-sm">{item.label}</span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
}
