import { motion } from 'framer-motion';
import { SMOOTH_EASE, SMOOTH_SPRING } from '../../components/motion';
import { SchoolLogo } from '../../components/SchoolLogo';
import { getInitials, useAttendance } from '../../context/AttendanceContext';
import { PegawaiScreen } from '../../types';

interface ScanBerhasilScreenProps {
  onNavigate: (screen: PegawaiScreen) => void;
}

export function ScanBerhasilScreen({ onNavigate }: ScanBerhasilScreenProps) {
  const { lastScanResult, currentUser, qrSessionCode, kioskSession } = useAttendance();

  const staffName = lastScanResult?.staffName ?? currentUser?.name ?? 'Ustadzah Siti Rahmawati, S.Pd';
  const staffInitials =
    lastScanResult?.staffInitials ?? getInitials(staffName);
  const staffRole = lastScanResult?.staffRole ?? currentUser?.role ?? 'Guru Kelas IV A';
  const staffUnit = lastScanResult?.staffUnit ?? currentUser?.unit ?? 'Guru';
  const status = lastScanResult?.status ?? 'Tepat Waktu';
  const scanTime = lastScanResult?.scanTime ?? '07:11 WITA';
  const dateLabel = lastScanResult?.dateLabel ?? 'Selasa, 15 Des 2026';
  const sessionLabel =
    lastScanResult?.sessionLabel ??
    (kioskSession === 'pulang' ? 'Absen Pulang (Sore)' : 'Absen Masuk (Pagi)');
  const lokasi = lastScanResult?.lokasi ?? 'Dewan Guru';
  const sessionCode = lastScanResult?.sessionCode ?? qrSessionCode;
  const isLate = status === 'Terlambat';
  const isPulangSession = sessionLabel.toLowerCase().includes('pulang');

  return (
    <div className="min-h-[calc(100vh-52px)] flex flex-col max-w-[430px] mx-auto px-gutter-md py-gutter-lg gap-gutter-lg">
      {/* Header Kontekstual */}
      <header className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xs flex items-center justify-center shrink-0">
            <SchoolLogo />
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-title-md text-light-on-surface">
              SDIT Al Izzah Pohuwato
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Presensi Guru &amp; Tata Usaha
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('scanner')}
          aria-label="Tutup halaman"
          className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant transition-colors duration-state-change hover:bg-light-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          <span className="material-symbols-outlined text-headline-sm">close</span>
        </button>
      </header>

      {/* Konten Utama Konfirmasi */}
      <main className="flex-1 flex flex-col gap-gutter-lg">
        {/* Banner Status Sukses */}
        <section className="flex flex-col items-center text-center gap-gutter-sm pt-gutter-sm">
          <motion.div
            initial={{ scale: 0.65, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SMOOTH_SPRING}
            className="w-16 h-16 rounded-full bg-success-container text-on-success-container flex items-center justify-center"
          >
            <span
              className="material-symbols-outlined material-symbols-filled text-headline-lg-mobile"
              aria-hidden="true"
            >
              check_circle
            </span>
          </motion.div>
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg-mobile text-light-on-surface text-balance">
              Alhamdulillah, Absen Tercatat
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Kehadiran Anda untuk {isPulangSession ? 'sesi pulang' : 'sesi pagi'} telah
              berhasil dikirim ke sistem sekolah.
            </p>
          </div>
        </section>

        {/* Kartu Detail Presensi */}
        <motion.article
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.08, ease: SMOOTH_EASE }}
          className="bg-light-surface-container-lowest text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
        >
          {/* Identitas Pegawai */}
          <div className="flex items-center gap-gutter-md pb-gutter-md border-b border-light-outline-variant">
            <div className="w-12 h-12 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <span className="font-headline text-title-md">{staffInitials}</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-body text-title-md text-light-on-surface">{staffName}</span>
              <span className="font-body text-label-sm text-light-on-surface-variant">
                {staffRole} • Unit {staffUnit}
              </span>
            </div>
          </div>

          {/* Rincian Waktu & Status */}
          <dl className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <dt className="font-body text-body-md text-light-on-surface-variant">
                Status Kehadiran
              </dt>
              <dd>
                <span
                  role="status"
                  className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full ${
                    isLate
                      ? 'bg-warning-container text-on-warning-container'
                      : 'bg-success-container text-on-success-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
                    {isLate ? 'schedule' : 'check_circle'}
                  </span>
                  <span className="font-body text-label-sm">{status}</span>
                </span>
              </dd>
            </div>

            <div className="flex items-center justify-between gap-gutter-sm">
              <dt className="font-body text-body-md text-light-on-surface-variant">Waktu Scan</dt>
              <dd className="font-mono text-mono-md text-light-primary tabular-nums">
                {scanTime}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-gutter-sm">
              <dt className="font-body text-body-md text-light-on-surface-variant">Tanggal</dt>
              <dd className="font-body text-label-lg text-light-on-surface">{dateLabel}</dd>
            </div>

            <div className="flex items-center justify-between gap-gutter-sm">
              <dt className="font-body text-body-md text-light-on-surface-variant">Sesi Absen</dt>
              <dd className="font-body text-label-lg text-light-on-surface">{sessionLabel}</dd>
            </div>

            <div className="flex items-center justify-between gap-gutter-sm">
              <dt className="font-body text-body-md text-light-on-surface-variant">
                Lokasi Kiosk
              </dt>
              <dd className="font-body text-label-lg text-light-on-surface">{lokasi}</dd>
            </div>
          </dl>

          {/* Kode Referensi */}
          <div className="p-gutter-sm rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-label-sm text-light-on-surface-variant">ID Sesi</span>
            <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
              {sessionCode}
            </span>
          </div>
        </motion.article>
      </main>

      {/* Tombol Aksi Bawah */}
      <footer className="flex flex-col gap-gutter-sm pt-gutter-sm">
        <button
          type="button"
          onClick={() => onNavigate('profil')}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[48px] rounded-md bg-light-primary text-light-on-primary font-body text-label-lg transition-colors duration-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          <span>Lihat Profil &amp; Rekap Bulan Ini</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('scanner')}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[48px] rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-lg transition-colors duration-state-change hover:bg-light-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          <span>Kembali ke Beranda</span>
        </button>
      </footer>
    </div>
  );
}
