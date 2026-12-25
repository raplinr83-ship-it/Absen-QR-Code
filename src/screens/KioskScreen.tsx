import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { SMOOTH_EASE, SMOOTH_SPRING } from '../components/motion';
import { ParallaxLayer } from '../components/ParallaxLayer';
import { QrMatrixSvg } from '../components/QrMatrixSvg';
import { SchoolLogo } from '../components/SchoolLogo';
import { ScrollReveal } from '../components/ScrollReveal';
import { useAttendance } from '../context/AttendanceContext';
import { KioskTheme, UnitKerja } from '../types';
import { playScanChime } from '../utils/audioChime';

const THEME_OPTIONS: Array<{ id: KioskTheme; label: string }> = [
  { id: 'standar', label: 'Standar' },
  { id: 'hijau-kontras', label: 'Hijau Kontras' },
  { id: 'marun-emas', label: 'Marun & Emas' },
  { id: 'mode-gelap', label: 'Mode Gelap' },
];

export function KioskScreen() {
  const {
    staffList,
    kioskLogs,
    kioskSession,
    kioskTheme,
    qrSeed,
    qrCountdown,
    qrSessionCode,
    qrRotationSeconds,
    scheduleConfig,
    currentUser,
    isCloudConnected,
    setKioskSession,
    setKioskTheme,
    updateScheduleConfig,
    refreshQR,
    publishKioskQr,
    simulateKioskScan,
  } = useAttendance();

  const isAdminUtama = currentUser?.access === 'Admin Utama';
  const lastPublishedRef = useRef<string>('');

  const [roleFilter, setRoleFilter] = useState<'semua' | UnitKerja>('semua');
  const [now, setNow] = useState(() => new Date());
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Publish active QR code to Firestore so teachers on separate phones can validate scans
  useEffect(() => {
    if (!isAdminUtama || !isCloudConnected) return;
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
    const key = `${kioskSession}:${qrSessionCode}`;
    if (lastPublishedRef.current === key) return;
    lastPublishedRef.current = key;
    void publishKioskQr(qrSessionCode, kioskSession);
  }, [isAdminUtama, isCloudConnected, qrSessionCode, kioskSession, publishKioskQr]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
      } else {
        document.exitFullscreen();
      }
    } catch {
      // ignore if fullscreen blocked in iframe
    }
  };

  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  const formattedClock = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')} WITA`;

  const isDark = kioskTheme === 'mode-gelap';
  const isGreenContrast = kioskTheme === 'hijau-kontras';
  const isMaroonGold = kioskTheme === 'marun-emas';

  const pageBg = isDark
    ? 'bg-dark-background text-dark-on-background'
    : isGreenContrast
    ? 'bg-light-surface-container text-light-on-background'
    : isMaroonGold
    ? 'bg-light-surface text-light-on-background'
    : 'bg-light-background text-light-on-background';

  const headerClass = isDark
    ? 'bg-dark-surface-container-low border border-dark-outline-variant'
    : isGreenContrast
    ? 'bg-light-primary border border-light-primary-container'
    : 'bg-light-surface-container-lowest border border-light-outline-variant';

  const qrCardClass = isDark
    ? 'bg-dark-surface-container-low text-dark-on-surface border border-dark-outline-variant'
    : isGreenContrast
    ? 'bg-light-surface-container-low text-light-on-surface border border-light-primary'
    : isMaroonGold
    ? 'bg-light-surface-container-lowest text-light-on-surface border border-gold-accent'
    : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant';

  const metricCardClass = isDark
    ? 'bg-dark-surface-container-low text-dark-on-surface border border-dark-outline-variant'
    : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant';

  const tableCardClass = isDark
    ? 'bg-dark-surface-container-low text-dark-on-surface border border-dark-outline-variant'
    : isMaroonGold
    ? 'bg-light-surface-container-lowest text-light-on-surface border border-gold-accent'
    : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant';

  const filteredLogs = kioskLogs
    .filter((item) => roleFilter === 'semua' || item.unit === roleFilter)
    .slice(0, 12);

  const guruCount = staffList.filter((s) => s.unit === 'Guru').length;
  const tuCount = staffList.filter((s) => s.unit === 'Tata Usaha').length;
  const yayasanCount = staffList.filter((s) => s.unit === 'Yayasan').length;
  const realTotal = staffList.length;
  const presentNames = new Set(
    kioskLogs.map((l) => l.name.toLowerCase())
  );
  const realHadir =
    staffList.filter(
      (s) =>
        s.todayStatus === 'Tepat Waktu' ||
        s.todayStatus === 'Terlambat' ||
        presentNames.has(s.name.toLowerCase())
    ).length;
  const percentText = realTotal > 0 ? `${((realHadir / realTotal) * 100).toFixed(1)}%` : '0.0%';
  const belumCount = Math.max(0, realTotal - realHadir);
  const lateCount = staffList.filter((s) => s.todayStatus === 'Terlambat').length;

  return (
    <div className={`min-h-screen transition-colors duration-state-change ${pageBg}`}>
      <div className="min-h-screen flex flex-col max-w-[1360px] mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg gap-gutter-lg">
        {/* Header Sekolah */}
        <header
          className={`rounded-xl px-gutter-lg py-gutter-md flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md ${headerClass}`}
        >
          <div className="flex items-center gap-gutter-md">
            <div
              className={`w-[52px] h-[52px] rounded-lg border p-gutter-xs flex items-center justify-center shrink-0 ${
                isDark
                  ? 'bg-dark-surface-container border-dark-outline-variant'
                  : 'bg-light-surface-container-low border-light-outline-variant'
              }`}
            >
              <SchoolLogo />
            </div>
            <div className="flex flex-col">
              <h1
                className={`font-headline text-headline-md ${
                  isDark
                    ? 'text-dark-on-surface'
                    : isGreenContrast
                    ? 'text-light-on-primary'
                    : 'text-light-on-surface'
                }`}
              >
                SDIT Al Izzah Pohuwato
              </h1>
              <p
                className={`font-body text-body-md text-balance ${
                  isDark
                    ? 'text-dark-on-surface-variant'
                    : isGreenContrast
                    ? 'text-light-on-primary-container'
                    : 'text-light-on-surface-variant'
                }`}
              >
                Kiosk Presensi QR Code Guru &amp; Tata Usaha
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-gutter-md">
            {/* Penunjuk Waktu Real-time */}
            <div className="flex flex-col items-start lg:items-end">
              <span
                className={`font-body text-label-sm ${
                  isDark
                    ? 'text-dark-on-surface-variant'
                    : isGreenContrast
                    ? 'text-light-on-primary-container'
                    : 'text-light-on-surface-variant'
                }`}
              >
                {formattedDate}
              </span>
              <span
                className={`font-mono text-headline-sm tabular-nums ${
                  isDark
                    ? 'text-dark-primary'
                    : isGreenContrast
                    ? 'text-light-on-primary'
                    : isMaroonGold
                    ? 'text-light-secondary'
                    : 'text-light-primary'
                }`}
              >
                {formattedClock}
              </span>
            </div>

            {/* Pemilih Tema Kiosk (4 Varian Stitch) */}
            <div
              className={`inline-flex p-gutter-xs rounded-lg border ${
                isDark
                  ? 'bg-dark-surface-container-high border-dark-outline-variant'
                  : isGreenContrast
                  ? 'bg-light-primary-container border-light-primary-container'
                  : 'bg-light-surface-container border-light-outline-variant'
              }`}
              role="group"
              aria-label="Tema tampilan kiosk"
            >
              {THEME_OPTIONS.map((t) => {
                const active = kioskTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setKioskTheme(t.id)}
                    className={`relative px-gutter-sm py-gutter-xs rounded-md font-body text-label-sm whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                      active
                        ? isDark
                          ? 'text-dark-primary'
                          : isGreenContrast
                          ? 'text-light-primary'
                          : 'text-light-on-surface'
                        : isDark
                        ? 'text-dark-on-surface-variant hover:text-dark-on-surface'
                        : isGreenContrast
                        ? 'text-light-on-primary-container hover:text-light-on-primary'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="kiosk-theme-pill"
                        transition={SMOOTH_SPRING}
                        className={`absolute inset-0 rounded-md z-0 ${
                          isDark
                            ? 'bg-dark-surface-container-low border border-dark-outline-variant'
                            : isGreenContrast
                            ? 'bg-light-surface-bright'
                            : 'bg-light-surface-container-lowest border border-light-outline-variant'
                        }`}
                      />
                    )}
                    <span className="relative z-10">{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Pemilih Sesi & Fullscreen */}
            <div className="flex items-center gap-gutter-sm">
              <div
                className={`inline-flex p-gutter-xs rounded-lg border ${
                  isDark
                    ? 'bg-dark-surface-container-high border-dark-outline-variant'
                    : isGreenContrast
                    ? 'bg-light-primary-container border-light-primary-container'
                    : 'bg-light-surface-container border-light-outline-variant'
                }`}
                role="tablist"
                aria-label="Sesi Absensi"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={kioskSession === 'masuk'}
                  onClick={() => setKioskSession('masuk')}
                  className={`relative px-gutter-md py-gutter-xs rounded-md font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                    kioskSession === 'masuk'
                      ? isDark
                        ? 'text-dark-on-primary'
                        : isGreenContrast
                        ? 'text-light-primary'
                        : isMaroonGold
                        ? 'text-light-on-secondary'
                        : 'text-light-on-primary'
                      : isDark
                      ? 'text-dark-on-surface-variant hover:text-dark-on-surface'
                      : isGreenContrast
                      ? 'text-light-on-primary-container hover:text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {kioskSession === 'masuk' && (
                    <motion.span
                      layoutId="kiosk-session-pill"
                      transition={SMOOTH_SPRING}
                      className={`absolute inset-0 rounded-md z-0 ${
                        isDark
                          ? 'bg-dark-primary'
                          : isGreenContrast
                          ? 'bg-light-surface-bright'
                          : isMaroonGold
                          ? 'bg-light-secondary'
                          : 'bg-light-primary'
                      }`}
                    />
                  )}
                  <span className="relative z-10">Absen Masuk</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={kioskSession === 'pulang'}
                  onClick={() => setKioskSession('pulang')}
                  className={`relative px-gutter-md py-gutter-xs rounded-md font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                    kioskSession === 'pulang'
                      ? isDark
                        ? 'text-dark-on-primary'
                        : isGreenContrast
                        ? 'text-light-primary'
                        : isMaroonGold
                        ? 'text-light-on-secondary'
                        : 'text-light-on-primary'
                      : isDark
                      ? 'text-dark-on-surface-variant hover:text-dark-on-surface'
                      : isGreenContrast
                      ? 'text-light-on-primary-container hover:text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {kioskSession === 'pulang' && (
                    <motion.span
                      layoutId="kiosk-session-pill"
                      transition={SMOOTH_SPRING}
                      className={`absolute inset-0 rounded-md z-0 ${
                        isDark
                          ? 'bg-dark-primary'
                          : isGreenContrast
                          ? 'bg-light-surface-bright'
                          : isMaroonGold
                          ? 'bg-light-secondary'
                          : 'bg-light-primary'
                      }`}
                    />
                  )}
                  <span className="relative z-10">Absen Pulang</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = !scheduleConfig.soundEnabled;
                  updateScheduleConfig({ soundEnabled: next });
                  if (next) playScanChime('Tepat Waktu');
                }}
                aria-label={scheduleConfig.soundEnabled ? 'Matikan suara notifikasi scan' : 'Aktifkan suara notifikasi scan'}
                title={scheduleConfig.soundEnabled ? 'Suara Scan: Aktif' : 'Suara Scan: Mati'}
                className={`inline-flex items-center justify-center w-[44px] h-[44px] rounded-md border transition-colors duration-state-change ${
                  isDark
                    ? 'bg-dark-surface-container-low text-dark-on-surface border-dark-outline-variant hover:bg-dark-surface-bright'
                    : isGreenContrast
                    ? 'bg-light-primary-container text-light-on-primary border-light-on-primary-container hover:opacity-90'
                    : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                }`}
              >
                <span className="material-symbols-outlined text-headline-sm">
                  {scheduleConfig.soundEnabled ? 'volume_up' : 'volume_off'}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label="Tampilan layar penuh"
                title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
                className={`inline-flex items-center justify-center w-[44px] h-[44px] rounded-md border transition-colors duration-state-change ${
                  isDark
                    ? 'bg-dark-surface-container-low text-dark-on-surface border-dark-outline-variant hover:bg-dark-surface-bright'
                    : isGreenContrast
                    ? 'bg-light-primary-container text-light-on-primary border-light-on-primary-container hover:opacity-90'
                    : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                }`}
              >
                <span className="material-symbols-outlined text-headline-sm">
                  {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Konten Utama: 5/12 QR Kiosk + 7/12 Ringkasan & Log Kehadiran */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start flex-1">
          {/* Kolom Kiri: Kartu QR Code Dinamis */}
          <section className="lg:col-span-5">
            <ParallaxLayer offset={14}>
              <ScrollReveal>
                <article className={`rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md ${qrCardClass}`}>
              <header className="flex flex-col gap-gutter-xs text-center">
                <div className="inline-flex items-center justify-center gap-gutter-xs self-center px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container mb-gutter-xs">
                  <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
                    verified_user
                  </span>
                  <span className="font-body text-label-sm">
                    {kioskSession === 'masuk' ? 'Sesi Pagi • Aktif' : 'Sesi Pulang • Aktif'}
                  </span>
                </div>
                <h2
                  className={`font-headline text-headline-md text-balance ${
                    isDark ? 'text-dark-on-surface' : 'text-light-on-surface'
                  }`}
                >
                  Assalamu&apos;alaikum, Selamat Bertugas
                </h2>
                <p
                  className={`font-body text-body-md text-pretty ${
                    isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                  }`}
                >
                  Buka aplikasi presensi di HP Anda lalu arahkan kamera ke kode QR di bawah ini.
                </p>
              </header>

              {/* Bingkai QR Code */}
              <div
                className={`flex flex-col items-center justify-center p-gutter-lg rounded-lg border gap-gutter-md ${
                  isDark
                    ? 'bg-dark-surface-container border-dark-outline-variant'
                    : 'bg-light-surface-container-low border-light-outline-variant'
                }`}
              >
                <motion.div
                  key={qrSeed}
                  initial={{ opacity: 0.4, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.28, ease: SMOOTH_EASE }}
                  className={`relative bg-light-surface-bright p-gutter-md rounded-lg border shadow-sm ${
                    isDark ? 'border-dark-outline-variant' : 'border-light-outline-variant'
                  }`}
                >
                  <QrMatrixSvg
                    value={qrSessionCode}
                    seed={qrSeed}
                    finderColor={isMaroonGold ? '#B6191A' : '#2A4900'}
                  />
                  {/* Emblem Tengah Kecil */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div
                      className={`w-12 h-12 rounded-md bg-light-surface-bright border p-gutter-xs shadow-sm flex items-center justify-center ${
                        isDark ? 'border-dark-outline-variant' : 'border-light-outline-variant'
                      }`}
                    >
                      <SchoolLogo alt="" />
                    </div>
                  </div>
                </motion.div>

                {/* Kode Sesi & Timer */}
                <div className="w-full flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between text-label-sm">
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        isDark ? 'text-dark-on-surface' : 'text-light-on-surface'
                      }`}
                    >
                      KODE: {qrSessionCode}
                    </span>
                    <span
                      className={`font-body text-label-sm tabular-nums ${
                        isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                      }`}
                    >
                      Perbarui dalam{' '}
                      <strong
                        className={`font-mono ${
                          isDark
                            ? 'text-dark-primary'
                            : isMaroonGold
                            ? 'text-light-secondary'
                            : 'text-light-primary'
                        }`}
                      >
                        {qrCountdown}d
                      </strong>
                    </span>
                  </div>
                  <div
                    className={`w-full h-2 rounded-full overflow-hidden ${
                      isDark ? 'bg-dark-surface-container-high' : 'bg-light-surface-container-high'
                    }`}
                  >
                    <motion.div
                      initial={false}
                      animate={{
                        scaleX: Math.max(0, Math.min(1, qrCountdown / Math.max(1, qrRotationSeconds))),
                      }}
                      transition={{ duration: 0.95, ease: 'linear' }}
                      style={{ transformOrigin: '0% 50%' }}
                      className={`w-full h-full rounded-full ${
                        isDark
                          ? 'bg-dark-primary'
                          : isMaroonGold
                          ? 'bg-light-secondary'
                          : 'bg-light-primary'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Tombol Aksi QR */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={refreshQR}
                  className={`flex-1 inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded-md font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                    isDark
                      ? 'bg-dark-primary text-dark-on-primary hover:bg-dark-on-primary-container'
                      : isMaroonGold
                      ? 'bg-light-secondary text-light-on-secondary hover:opacity-90'
                      : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    refresh
                  </span>
                  <span>Perbarui QR Sekarang</span>
                </motion.button>

                {isAdminUtama && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={simulateKioskScan}
                    className={`inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-md border font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                      isDark
                        ? 'bg-dark-surface-container-low text-dark-on-surface border-dark-outline-variant hover:bg-dark-surface-bright'
                        : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      qr_code_scanner
                    </span>
                    <span>Simulasi Scan</span>
                  </motion.button>
                )}
              </div>

              {/* Info Jam Operasional */}
              <footer
                className={`pt-gutter-sm border-t flex items-center justify-between gap-gutter-sm text-label-sm ${
                  isDark
                    ? 'border-dark-outline-variant text-dark-on-surface-variant'
                    : 'border-light-outline-variant text-light-on-surface-variant'
                }`}
              >
                <span className="font-body text-label-sm">
                  {kioskSession === 'masuk'
                    ? `Masuk: ${scheduleConfig.jamMasukStart} – ${scheduleConfig.batasTelat} WITA`
                    : `Pulang: ${scheduleConfig.jamPulangStart} – ${scheduleConfig.jamPulangEnd} WITA`}
                </span>
                <span className="font-body text-label-sm">Lokasi: Dewan Guru</span>
              </footer>
              </article>
              </ScrollReveal>
            </ParallaxLayer>
          </section>

          {/* Kolom Kanan: Ringkasan Kehadiran & Log Terbaru */}
          <section className="lg:col-span-7 flex flex-col gap-gutter-lg">
            {/* Ringkasan 3 Metrik */}
            <ScrollReveal delay={0.08}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-stretch">
              <article
                className={`hover-card h-full rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm ${metricCardClass}`}
              >
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span
                    className={`font-body text-label-sm ${
                      isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                    }`}
                  >
                    Total Guru &amp; TU
                  </span>
                  <span
                    className={`material-symbols-outlined text-title-md ${
                      isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                    }`}
                    aria-hidden="true"
                  >
                    groups
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span
                    className={`font-headline text-headline-lg-mobile sm:text-headline-lg tabular-nums ${
                      isDark ? 'text-dark-on-surface' : 'text-light-on-surface'
                    }`}
                  >
                    {realTotal}
                  </span>
                  <span
                    className={`font-body text-label-sm ${
                      isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {guruCount} Guru • {tuCount} TU
                    {yayasanCount > 0 ? ` • ${yayasanCount} Yayasan` : ''}
                  </span>
                </div>
              </article>

              <article
                className={`hover-card h-full rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm ${metricCardClass}`}
              >
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span
                    className={`font-body text-label-sm ${
                      isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                    }`}
                  >
                    Sudah Hadir
                  </span>
                  <span
                    className={`material-symbols-outlined text-title-md ${
                      isDark ? 'text-dark-primary' : 'text-success'
                    }`}
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <motion.span
                    key={realHadir}
                    initial={{ opacity: 0.5, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                    className={`font-headline text-headline-lg-mobile sm:text-headline-lg tabular-nums ${
                      isDark
                        ? 'text-dark-primary'
                        : isMaroonGold
                        ? 'text-light-secondary'
                        : 'text-light-primary'
                    }`}
                  >
                    {realHadir}
                  </motion.span>
                  <span
                    className={`font-mono text-mono-sm tabular-nums ${
                      isDark ? 'text-dark-primary' : 'text-success'
                    }`}
                  >
                    {percentText}
                  </span>
                </div>
              </article>

              <article
                className={`hover-card h-full rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm ${metricCardClass}`}
              >
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span
                    className={`font-body text-label-sm ${
                      isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                    }`}
                  >
                    Belum Absen
                  </span>
                  <span
                    className={`material-symbols-outlined text-title-md ${
                      isDark ? 'text-gold-accent' : 'text-warning'
                    }`}
                    aria-hidden="true"
                  >
                    hourglass_top
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <motion.span
                    key={belumCount}
                    initial={{ opacity: 0.5, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                    className={`font-headline text-headline-lg-mobile sm:text-headline-lg tabular-nums ${
                      isDark ? 'text-dark-secondary' : 'text-light-secondary'
                    }`}
                  >
                    {belumCount}
                  </motion.span>
                  <span
                    className={`font-body text-label-sm ${
                      isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {lateCount} Terlambat
                  </span>
                </div>
              </article>
              </div>
            </ScrollReveal>

            {/* Panel Log Kehadiran Terbaru */}
            <ScrollReveal delay={0.14}>
              <article className={`rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md ${tableCardClass}`}>
              <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <h2
                    className={`font-headline text-headline-sm ${
                      isDark ? 'text-dark-on-surface' : 'text-light-on-surface'
                    }`}
                  >
                    Kehadiran Terbaru Hari Ini
                  </h2>
                  <p
                    className={`font-body text-body-md ${
                      isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                    }`}
                  >
                    Daftar otomatis diperbarui setiap ada pemindaian QR berhasil.
                  </p>
                </div>

                {/* Filter Peran */}
                <div
                  className={`inline-flex p-gutter-xs rounded-lg border self-start sm:self-auto ${
                    isDark
                      ? 'bg-dark-surface-container-high border-dark-outline-variant'
                      : 'bg-light-surface-container border-light-outline-variant'
                  }`}
                  role="group"
                  aria-label="Filter peran"
                >
                  {(['semua', 'Guru', 'Tata Usaha', 'Yayasan'] as const).map((unit) => {
                    const active = roleFilter === unit;
                    return (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => setRoleFilter(unit)}
                        className={`relative px-gutter-sm py-gutter-xs rounded-md font-body text-label-sm whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                          active
                            ? isDark
                              ? 'text-dark-on-surface'
                              : 'text-light-on-surface'
                            : isDark
                            ? 'text-dark-on-surface-variant hover:text-dark-on-surface'
                            : 'text-light-on-surface-variant hover:text-light-on-surface'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="kiosk-role-filter-pill"
                            transition={SMOOTH_SPRING}
                            className={`absolute inset-0 rounded-md z-0 ${
                              isDark
                                ? 'bg-dark-surface-container-low border border-dark-outline-variant'
                                : 'bg-light-surface-container-lowest border border-light-outline-variant'
                            }`}
                          />
                        )}
                        <span className="relative z-10">{unit === 'semua' ? 'Semua' : unit}</span>
                      </button>
                    );
                  })}
                </div>
              </header>

              <div
                className={`w-full overflow-x-auto rounded-lg border ${
                  isDark ? 'border-dark-outline-variant' : 'border-light-outline-variant'
                }`}
              >
                <table className="w-full text-left border-collapse">
                  <thead
                    className={`border-b ${
                      isDark
                        ? 'bg-dark-surface-container border-dark-outline-variant'
                        : 'bg-light-surface-container-low border-light-outline-variant'
                    }`}
                  >
                    <tr>
                      <th scope="col" className="px-gutter-md py-gutter-sm">
                        <span
                          className={`font-body text-label-sm ${
                            isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                          }`}
                        >
                          Nama &amp; Jabatan
                        </span>
                      </th>
                      <th scope="col" className="px-gutter-md py-gutter-sm">
                        <span
                          className={`font-body text-label-sm ${
                            isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                          }`}
                        >
                          Unit
                        </span>
                      </th>
                      <th scope="col" className="px-gutter-md py-gutter-sm">
                        <span
                          className={`font-body text-label-sm ${
                            isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                          }`}
                        >
                          Waktu Scan
                        </span>
                      </th>
                      <th scope="col" className="px-gutter-md py-gutter-sm text-right">
                        <span
                          className={`font-body text-label-sm ${
                            isDark ? 'text-dark-on-surface-variant' : 'text-light-on-surface-variant'
                          }`}
                        >
                          Status
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody
                    className={`divide-y ${
                      isDark ? 'divide-dark-outline-variant' : 'divide-light-outline-variant'
                    }`}
                  >
                    <AnimatePresence initial={false}>
                      {filteredLogs.map((item) => {
                        const isLate = item.status === 'Terlambat';
                        const badgeClass = isLate
                          ? 'bg-warning-container text-on-warning-container'
                          : 'bg-success-container text-on-success-container';
                        const iconName = isLate ? 'schedule' : 'check_circle';

                        return (
                          <motion.tr
                            key={item.id}
                            layout
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                            className={`transition-colors duration-state-change ${
                              isDark
                                ? 'hover:bg-dark-surface-container'
                                : 'hover:bg-light-surface-container-low'
                            }`}
                          >
                            <td className="px-gutter-md py-gutter-sm">
                              <div className="flex flex-col">
                                <span
                                  className={`font-body text-title-md ${
                                    isDark ? 'text-dark-on-surface' : 'text-light-on-surface'
                                  }`}
                                >
                                  {item.name}
                                </span>
                                <span
                                  className={`font-body text-label-sm ${
                                    isDark
                                      ? 'text-dark-on-surface-variant'
                                      : 'text-light-on-surface-variant'
                                  }`}
                                >
                                  {item.role}
                                </span>
                              </div>
                            </td>
                            <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                              <span
                                className={`font-body text-body-md ${
                                  isDark
                                    ? 'text-dark-on-surface-variant'
                                    : 'text-light-on-surface-variant'
                                }`}
                              >
                                {item.unit}
                              </span>
                            </td>
                            <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                              <span
                                className={`font-mono text-mono-md tabular-nums ${
                                  isDark ? 'text-dark-on-surface' : 'text-light-on-surface'
                                }`}
                              >
                                {item.time}
                              </span>
                            </td>
                            <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full whitespace-nowrap ${badgeClass}`}
                              >
                                <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
                                  {iconName}
                                </span>
                                <span className="font-body text-label-sm">{item.status}</span>
                              </span>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
              </article>
            </ScrollReveal>
          </section>
        </main>
      </div>
    </div>
  );
}
