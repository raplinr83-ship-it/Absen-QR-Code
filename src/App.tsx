import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackToTopButton } from './components/BackToTopButton';
import { ErrorBoundary } from './components/ErrorBoundary';
import { pageVariants, SMOOTH_SPRING } from './components/motion';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ScrollProgressBar } from './components/ParallaxLayer';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SchoolLogo } from './components/SchoolLogo';
import { AttendanceProvider, useAttendance } from './context/AttendanceContext';
import { CetakKartuScreen } from './screens/CetakKartuScreen';
import { DashboardAdminScreen } from './screens/DashboardAdminScreen';
import { KelolaGuruScreen } from './screens/KelolaGuruScreen';
import { KioskScreen } from './screens/KioskScreen';
import { PanduanPresentasiScreen } from './screens/PanduanPresentasiScreen';
import { LengkapiProfilScreen } from './screens/pegawai/LengkapiProfilScreen';
import { MobilePegawaiPortal } from './screens/pegawai/MobilePegawaiPortal';
import { AccessRole, AppPortal } from './types';

interface PortalDefinition {
  id: AppPortal;
  label: string;
  icon: string;
  roles: Array<AccessRole | 'guest'>;
}

const PORTALS: PortalDefinition[] = [
  { id: 'pegawai', label: 'Aplikasi Pegawai', icon: 'smartphone', roles: ['guest', 'Pengguna', 'Pemantau', 'Direktur Pendidikan', 'Admin Utama'] },
  { id: 'kiosk', label: 'Kiosk QR', icon: 'qr_code_2', roles: ['guest', 'Admin Utama'] },
  { id: 'admin-rekap', label: 'Dashboard Admin TU', icon: 'analytics', roles: ['Pemantau', 'Direktur Pendidikan', 'Admin Utama'] },
  { id: 'admin-kelola', label: 'Kelola Guru', icon: 'manage_accounts', roles: ['Admin Utama'] },
  { id: 'cetak-kartu', label: 'Cetak Kartu ID', icon: 'badge', roles: ['Pemantau', 'Direktur Pendidikan', 'Admin Utama'] },
  { id: 'panduan', label: 'Panduan Presentasi', icon: 'slideshow', roles: ['Admin Utama'] },
];

function getRoleLabel(access: AccessRole): string {
  if (access === 'Admin Utama') return 'Admin Utama';
  if (access === 'Direktur Pendidikan') return 'Direktur Pendidikan';
  if (access === 'Pemantau') return 'Kepala Sekolah';
  return 'Guru / Staf';
}

function AppShell() {
  const { kioskTheme, currentUser, logoutEmployee, authReady, needsProfileCompletion } =
    useAttendance();
  const [activePortal, setActivePortal] = useState<AppPortal>('pegawai');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountMenuOpen]);

  const handleNavigatePortal = (portal: AppPortal) => {
    if (allowedPortalIds.includes(portal)) {
      setActivePortal(portal);
      setMobileMenuOpen(false);
      setAccountMenuOpen(false);
    }
  };

  const handleLogout = () => {
    logoutEmployee();
    setActivePortal('pegawai');
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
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

  if (needsProfileCompletion) {
    return (
      <>
        <LengkapiProfilScreen onLogout={handleLogout} />
        <OfflineIndicator />
      </>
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
                className={`relative w-full flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm min-h-[44px] rounded-md font-body text-label-lg text-left whitespace-nowrap transition-all duration-150 ${
                  active
                    ? isKioskDark
                      ? 'text-dark-on-primary'
                      : 'text-light-on-primary'
                    : isKioskDark
                    ? 'text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container hover:translate-x-0.5'
                    : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container hover:translate-x-0.5'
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
      <div className="flex-1 min-w-0 overflow-x-clip flex flex-col">
        {!isFullscreen && !(activePortal === 'pegawai' && !currentUser) && (
          <header
            className={`no-print hidden lg:flex sticky top-0 z-20 h-[56px] px-gutter-lg border-b backdrop-blur-md items-center justify-between gap-gutter-lg transition-colors duration-200 ${
              isKioskDark
                ? 'bg-dark-surface-container-low/90 border-dark-outline-variant text-dark-on-surface'
                : 'bg-light-surface-container-lowest/90 border-light-outline-variant text-light-on-surface'
            }`}
          >
            <div className="flex items-center gap-gutter-xs min-w-0 font-body text-label-lg">
              <span className={`truncate ${mutedText}`}>SDIT Al Izzah Pohuwato</span>
              <span aria-hidden="true" className={mutedText}>
                /
              </span>
              <span className="truncate font-headline text-label-lg">
                {PORTALS.find((p) => p.id === activePortal)?.label ?? 'Presensi QR'}
              </span>
            </div>
            <ScrollProgressBar />

            <div className="flex items-center gap-gutter-md shrink-0 font-body text-label-sm">
              <span className={`whitespace-nowrap ${mutedText}`}>
                {new Intl.DateTimeFormat('id-ID', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                }).format(new Date())}
              </span>
              {currentUser && (
                <>
                  <span aria-hidden="true" className={mutedText}>
                    ·
                  </span>
                  <div ref={accountMenuRef} className="relative">
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={accountMenuOpen}
                      onClick={() => setAccountMenuOpen((open) => !open)}
                      className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 rounded-md border transition-all duration-150 whitespace-nowrap font-medium ${
                        isKioskDark
                          ? 'border-dark-outline-variant text-dark-on-surface hover:bg-dark-surface-container hover:border-gold-accent/70'
                          : 'border-light-outline-variant text-light-on-surface hover:bg-light-surface-container hover:border-gold-accent/70'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-title-md ${
                          isKioskDark ? 'text-dark-primary' : 'text-light-primary'
                        }`}
                        aria-hidden="true"
                      >
                        account_circle
                      </span>
                      <span className="max-w-[180px] truncate">{currentUser.name}</span>
                      <span className={`font-normal ${mutedText}`}>
                        ({getRoleLabel(currentUser.access)})
                      </span>
                      <span
                        className={`material-symbols-outlined text-title-md transition-transform duration-150 ${
                          accountMenuOpen ? 'rotate-180' : ''
                        } ${mutedText}`}
                        aria-hidden="true"
                      >
                        expand_more
                      </span>
                    </button>

                    <AnimatePresence>
                      {accountMenuOpen && (
                        <motion.div
                          role="menu"
                          aria-label="Menu akun"
                          initial={{ opacity: 0, y: -6, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -6, scale: 0.97 }}
                          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                          className={`absolute right-0 mt-2 w-60 rounded-lg border shadow-lg py-1.5 z-50 ${
                            isKioskDark
                              ? 'bg-dark-surface-container-low border-dark-outline-variant text-dark-on-surface'
                              : 'bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface'
                          }`}
                        >
                          <div
                            className={`px-gutter-md py-2 border-b ${
                              isKioskDark ? 'border-dark-outline-variant' : 'border-light-outline-variant'
                            }`}
                          >
                            <p className="font-body text-label-lg truncate">{currentUser.name}</p>
                            <p className={`font-body text-label-sm truncate ${mutedText}`}>
                              {getRoleLabel(currentUser.access)}
                            </p>
                          </div>

                          <div className="py-1 flex flex-col">
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => handleNavigatePortal('pegawai')}
                              className={`w-full flex items-center gap-gutter-sm px-gutter-md py-2 font-body text-label-sm text-left transition-colors duration-150 ${
                                isKioskDark
                                  ? 'hover:bg-dark-surface-container'
                                  : 'hover:bg-light-surface-container'
                              }`}
                            >
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                smartphone
                              </span>
                              <span>Aplikasi Pegawai</span>
                            </button>

                            {(currentUser.access === 'Pemantau' ||
                              currentUser.access === 'Direktur Pendidikan' ||
                              currentUser.access === 'Admin Utama') && (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => handleNavigatePortal('cetak-kartu')}
                                className={`w-full flex items-center gap-gutter-sm px-gutter-md py-2 font-body text-label-sm text-left transition-colors duration-150 ${
                                  isKioskDark
                                    ? 'hover:bg-dark-surface-container'
                                    : 'hover:bg-light-surface-container'
                                }`}
                              >
                                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                  badge
                                </span>
                                <span>Cetak Kartu ID</span>
                              </button>
                            )}

                            {currentUser.access === 'Admin Utama' && (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => handleNavigatePortal('admin-kelola')}
                                className={`w-full flex items-center gap-gutter-sm px-gutter-md py-2 font-body text-label-sm text-left transition-colors duration-150 ${
                                  isKioskDark
                                    ? 'hover:bg-dark-surface-container'
                                    : 'hover:bg-light-surface-container'
                                }`}
                              >
                                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                  manage_accounts
                                </span>
                                <span>Kelola Guru</span>
                              </button>
                            )}
                          </div>

                          <div
                            className={`pt-1 mt-1 border-t ${
                              isKioskDark ? 'border-dark-outline-variant' : 'border-light-outline-variant'
                            }`}
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={handleLogout}
                              className={`w-full flex items-center gap-gutter-sm px-gutter-md py-2 font-body text-label-sm text-left text-light-error transition-colors duration-150 ${
                                isKioskDark
                                  ? 'hover:bg-dark-surface-container'
                                  : 'hover:bg-light-error-container/50'
                              }`}
                            >
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                logout
                              </span>
                              <span>Keluar</span>
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </>
              )}
            </div>
          </header>
        )}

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
      <BackToTopButton />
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
