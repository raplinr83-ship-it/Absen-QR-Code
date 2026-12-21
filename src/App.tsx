import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { pageVariants, SMOOTH_SPRING } from './components/motion';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SchoolLogo } from './components/SchoolLogo';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
      setMobileMenuOpen(false);
    }
  };

  const handleLogout = () => {
    logoutEmployee();
    setActivePortal('pegawai');
    setMobileMenuOpen(false);
  };

  const isTeacherOnly = currentUser?.access === 'Pengguna';
  const isKioskDark = activePortal === 'kiosk' && kioskTheme === 'mode-gelap';

  const sidebarItems = isTeacherOnly
    ? PORTALS.filter((p) => p.id === 'pegawai')
    : allowedPortals;

  if (!authReady) {
    return (
      <div className="min-h-screen bg-light-background text-light-on-background flex items-center justify-center p-gutter-lg">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Memuat sesi presensi...
        </p>
      </div>
    );
  }

  const sidebarBg = isKioskDark
    ? 'bg-dark-surface-container-low border-dark-outline-variant text-dark-on-surface'
    : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface';

  const mutedText = isKioskDark
    ? 'text-dark-on-surface-variant'
    : 'text-light-on-surface-variant';

  const renderSidebarContent = (isDrawer = false) => (
    <div className="flex flex-col h-full justify-between">
      {/* Header Brand di Sidebar */}
      <div className="flex flex-col">
        <div
          className={`px-gutter-md py-gutter-lg border-b flex items-center justify-between gap-gutter-sm ${
            isKioskDark ? 'border-dark-outline-variant' : 'border-light-outline-variant'
          }`}
        >
          <div className="flex items-center gap-gutter-sm min-w-0">
            <div
              className={`w-10 h-10 rounded-lg border p-1 flex items-center justify-center shrink-0 ${
                isKioskDark
                  ? 'bg-dark-surface-container border-dark-outline-variant'
                  : 'bg-light-surface-container-low border-light-outline-variant'
              }`}
            >
              <SchoolLogo alt="Logo SDIT Al Izzah" />
            </div>
            <div className="flex flex-col min-w-0">
              <span
                className={`font-headline text-label-lg truncate ${
                  isKioskDark ? 'text-dark-on-surface' : 'text-light-primary'
                }`}
              >
                Presensi QR
              </span>
              <span className={`font-body text-label-sm truncate ${mutedText}`}>
                SDIT Al Izzah
              </span>
            </div>
          </div>

          {isDrawer && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Tutup menu"
              className={`inline-flex items-center justify-center w-9 h-9 rounded-md border transition-colors ${
                isKioskDark
                  ? 'border-dark-outline-variant hover:bg-dark-surface-container'
                  : 'border-light-outline-variant hover:bg-light-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-title-md">close</span>
            </button>
          )}
        </div>

        {/* Daftar Menu Navigasi Kiri */}
        <nav
          aria-label="Menu navigasi utama"
          className="px-gutter-sm py-gutter-md flex flex-col gap-1 overflow-y-auto"
        >
          <span className={`px-gutter-sm pb-1 font-body text-label-sm ${mutedText}`}>
            Menu Utama
          </span>
          {sidebarItems.map((portal) => {
            const active = activePortal === portal.id;
            return (
              <button
                key={portal.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNavigatePortal(portal.id)}
                className={`relative w-full flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm min-h-[44px] rounded-md font-body text-label-lg text-left whitespace-nowrap transition-colors duration-150 ${
                  active
                    ? isKioskDark
                      ? 'text-dark-on-primary'
                      : 'text-light-on-primary'
                    : isKioskDark
                    ? 'text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container'
                    : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={isDrawer ? 'active-drawer-pill' : 'active-sidebar-pill'}
                    transition={SMOOTH_SPRING}
                    className={`absolute inset-0 rounded-md z-0 ${
                      isKioskDark ? 'bg-dark-primary' : 'bg-light-primary'
                    }`}
                  />
                )}
                <span
                  className="relative z-10 material-symbols-outlined text-title-md shrink-0"
                  aria-hidden="true"
                >
                  {portal.icon}
                </span>
                <span className="relative z-10 truncate">{portal.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Sidebar: Pasang Aplikasi & Akun */}
      <div
        className={`px-gutter-md py-gutter-md border-t flex flex-col gap-gutter-sm ${
          isKioskDark ? 'border-dark-outline-variant' : 'border-light-outline-variant'
        }`}
      >
        <PWAInstallButton compact className="w-full justify-center min-h-[40px]" />

        {currentUser && (
          <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
            <div className="flex flex-col min-w-0 px-1">
              <span
                className={`font-body text-label-lg truncate ${
                  isKioskDark ? 'text-dark-on-surface' : 'text-light-on-surface'
                }`}
              >
                {currentUser.name}
              </span>
              <span className={`font-body text-label-sm truncate ${mutedText}`}>
                {getRoleLabel(currentUser.access)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className={`w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs min-h-[40px] rounded-md border font-body text-label-sm whitespace-nowrap transition-colors duration-150 ${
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
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      className={`min-h-screen flex flex-col lg:flex-row transition-colors duration-200 ${
        isKioskDark
          ? 'bg-dark-background text-dark-on-background'
          : 'bg-light-background text-light-on-background'
      }`}
    >
      {/* Bilah Atas Ringkas Khusus Layar Kecil (Mobile / Tablet) */}
      {!isFullscreen && (
        <header
          className={`no-print lg:hidden sticky top-0 z-30 border-b px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm backdrop-blur-md ${sidebarBg}`}
        >
          <div className="flex items-center gap-gutter-sm min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className={`inline-flex items-center justify-center w-10 h-10 rounded-md border shrink-0 transition-colors ${
                isKioskDark
                  ? 'border-dark-outline-variant hover:bg-dark-surface-container'
                  : 'border-light-outline-variant hover:bg-light-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-headline-sm">menu</span>
            </button>
            <span
              className={`font-headline text-label-lg whitespace-nowrap truncate ${
                isKioskDark ? 'text-dark-on-surface' : 'text-light-primary'
              }`}
            >
              Presensi QR · Al Izzah
            </span>
          </div>

          {currentUser && (
            <span className={`font-body text-label-sm whitespace-nowrap shrink-0 ${mutedText}`}>
              {getRoleLabel(currentUser.access)}
            </span>
          )}
        </header>
      )}

      {/* Sidebar Kiri Tetap Khusus Desktop */}
      {!isFullscreen && (
        <aside
          aria-label="Panel menu samping kiri"
          className={`no-print hidden lg:flex lg:flex-col w-[256px] shrink-0 border-r sticky top-0 h-screen z-20 ${sidebarBg}`}
        >
          {renderSidebarContent(false)}
        </aside>
      )}

      {/* Drawer Sidebar Kiri Khusus Mobile / Tablet */}
      <AnimatePresence>
        {mobileMenuOpen && !isFullscreen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-light-inverse-surface/50 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              aria-label="Menu navigasi mobile"
              className={`relative z-10 w-[272px] max-w-[82vw] h-full border-r shadow-xl ${sidebarBg}`}
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Area Konten Utama */}
      <div className="flex-1 min-w-0 overflow-x-clip">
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
