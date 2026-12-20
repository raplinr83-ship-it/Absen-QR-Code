import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { pageVariants, SMOOTH_SPRING } from './components/motion';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { AttendanceProvider, useAttendance } from './context/AttendanceContext';
import { CetakKartuScreen } from './screens/CetakKartuScreen';
import { DashboardAdminScreen } from './screens/DashboardAdminScreen';
import { KelolaGuruScreen } from './screens/KelolaGuruScreen';
import { KioskScreen } from './screens/KioskScreen';
import { PanduanPresentasiScreen } from './screens/PanduanPresentasiScreen';
import { MobilePegawaiPortal } from './screens/pegawai/MobilePegawaiPortal';
import { AccessRole, AppPortal } from './types';

interface PortalDefinition {
  id: AppPortal;
  label: string;
  icon: string;
  roles: Array<AccessRole | 'guest'>;
}

const PORTALS: PortalDefinition[] = [
  { id: 'pegawai', label: 'Aplikasi Pegawai', icon: 'smartphone', roles: ['guest', 'Pengguna', 'Pemantau', 'Admin Utama'] },
  { id: 'kiosk', label: 'Kiosk QR', icon: 'qr_code_2', roles: ['guest', 'Admin Utama'] },
  { id: 'admin-rekap', label: 'Dashboard Admin TU', icon: 'analytics', roles: ['Pemantau', 'Admin Utama'] },
  { id: 'admin-kelola', label: 'Kelola Guru', icon: 'manage_accounts', roles: ['Admin Utama'] },
  { id: 'cetak-kartu', label: 'Cetak Kartu ID', icon: 'badge', roles: ['Pemantau', 'Admin Utama'] },
  { id: 'panduan', label: 'Panduan Presentasi', icon: 'slideshow', roles: ['Admin Utama'] },
];

function getRoleLabel(access: AccessRole): string {
  if (access === 'Admin Utama') return 'Admin Utama';
  if (access === 'Pemantau') return 'Kepala Sekolah';
  return 'Guru / Staf';
}

function AppShell() {
  const { kioskTheme, currentUser, logoutEmployee, authReady } = useAttendance();
  const [activePortal, setActivePortal] = useState<AppPortal>('pegawai');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const activeRole: AccessRole | 'guest' = currentUser ? currentUser.access : 'guest';

  const allowedPortals = useMemo(
    () => PORTALS.filter((portal) => portal.roles.includes(activeRole)),
    [activeRole]
  );

  const allowedPortalIds = useMemo(
    () => allowedPortals.map((p) => p.id),
    [allowedPortals]
  );

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!allowedPortalIds.includes(activePortal)) {
      setActivePortal(allowedPortalIds[0] ?? 'pegawai');
    }
  }, [activePortal, allowedPortalIds]);

  const handleNavigatePortal = (portal: AppPortal) => {
    if (allowedPortalIds.includes(portal)) {
      setActivePortal(portal);
    }
  };

  const handleLogout = () => {
    logoutEmployee();
    setActivePortal('pegawai');
  };

  const isTeacherOnly = currentUser?.access === 'Pengguna';
  const isKioskDark = activePortal === 'kiosk' && kioskTheme === 'mode-gelap';

  if (!authReady) {
    return (
      <div className="min-h-screen bg-light-background text-light-on-background flex items-center justify-center p-gutter-lg">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Memuat sesi presensi...
        </p>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-200 ${
        isKioskDark
          ? 'bg-dark-background text-dark-on-background'
          : 'bg-light-background text-light-on-background'
      }`}
    >
      {!isFullscreen && (
        <nav
          aria-label="Portal sistem presensi"
          className={`no-print border-b px-gutter-md sm:px-gutter-lg py-gutter-sm sticky top-0 z-30 backdrop-blur-md transition-colors duration-200 ${
            isKioskDark
              ? 'bg-dark-surface-container-low/95 border-dark-outline-variant'
              : 'bg-light-surface-container-lowest/95 border-light-outline-variant'
          }`}
        >
          <div className="max-w-[1360px] mx-auto flex items-center justify-between gap-gutter-md overflow-x-auto">
            <span
              className={`font-headline text-label-lg whitespace-nowrap shrink-0 ${
                isKioskDark ? 'text-dark-on-surface' : 'text-light-primary'
              }`}
            >
              Presensi QR · Al Izzah
            </span>

            {!isTeacherOnly && (
              <div className="flex items-center gap-gutter-xs shrink-0" role="tablist">
                {allowedPortals.map((portal) => {
                  const active = activePortal === portal.id;
                  return (
                    <button
                      key={portal.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleNavigatePortal(portal.id)}
                      className={`relative inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-[38px] rounded-md font-body text-label-sm whitespace-nowrap shrink-0 transition-colors duration-150 ${
                        active
                          ? isKioskDark
                            ? 'text-dark-on-primary'
                            : 'text-light-on-primary'
                          : isKioskDark
                          ? 'text-dark-on-surface-variant hover:text-dark-on-surface'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="active-portal-pill"
                          transition={SMOOTH_SPRING}
                          className={`absolute inset-0 rounded-md z-0 ${
                            isKioskDark ? 'bg-dark-primary' : 'bg-light-primary'
                          }`}
                        />
                      )}
                      <span
                        className="relative z-10 material-symbols-outlined text-title-md"
                        aria-hidden="true"
                      >
                        {portal.icon}
                      </span>
                      <span className="relative z-10">{portal.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-gutter-sm shrink-0">
              <PWAInstallButton compact />
              {currentUser && (
                <>
                  <span
                    className={`font-body text-label-sm whitespace-nowrap ${
                      isKioskDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {getRoleLabel(currentUser.access)}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs min-h-[34px] rounded-md border font-body text-label-sm whitespace-nowrap transition-colors duration-150 ${
                      isKioskDark
                        ? 'border-dark-outline-variant text-dark-on-surface hover:bg-dark-surface-container'
                        : 'border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      logout
                    </span>
                    <span>Keluar</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </nav>
      )}

      <div className="flex-1 overflow-x-clip">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activePortal}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {activePortal === 'kiosk' && allowedPortalIds.includes('kiosk') && <KioskScreen />}
            {activePortal === 'pegawai' && <MobilePegawaiPortal />}
            {activePortal === 'admin-rekap' && allowedPortalIds.includes('admin-rekap') && (
              <DashboardAdminScreen
                onOpenKelola={() => handleNavigatePortal('admin-kelola')}
                onOpenCetakKartu={() => handleNavigatePortal('cetak-kartu')}
              />
            )}
            {activePortal === 'admin-kelola' && allowedPortalIds.includes('admin-kelola') && (
              <KelolaGuruScreen
                onBackToRecap={() => handleNavigatePortal('admin-rekap')}
                onOpenCetakKartu={() => handleNavigatePortal('cetak-kartu')}
              />
            )}
            {activePortal === 'cetak-kartu' && allowedPortalIds.includes('cetak-kartu') && (
              <CetakKartuScreen
                onBack={() =>
                  handleNavigatePortal(
                    currentUser?.access === 'Admin Utama' ? 'admin-kelola' : 'admin-rekap'
                  )
                }
              />
            )}
            {activePortal === 'panduan' && allowedPortalIds.includes('panduan') && (
              <PanduanPresentasiScreen onNavigatePortal={handleNavigatePortal} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AttendanceProvider>
          <AppShell />
        </AttendanceProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
