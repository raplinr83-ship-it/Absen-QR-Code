import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { modalBackdropVariants, modalDialogVariants } from '../../components/motion';
import { SchoolLogo } from '../../components/SchoolLogo';
import { ScrollReveal } from '../../components/ScrollReveal';
import { StaffIdCard } from '../../components/StaffIdCard';
import { getInitials, useAttendance } from '../../context/AttendanceContext';
import { PegawaiScreen } from '../../types';
import { MobileBottomNav } from './MobileBottomNav';

interface ProfilGuruScreenProps {
  onNavigate: (screen: PegawaiScreen) => void;
  onLogout: () => void;
}

export function ProfilGuruScreen({ onNavigate, onLogout }: ProfilGuruScreenProps) {
  const {
    currentUser,
    staffList,
    primaryAdminName,
    scheduleConfig,
    isGoogleAuth,
    authEmail,
  } = useAttendance();
  const profile =
    currentUser ??
    staffList.find((s) => s.username === 'siti.rahmawati') ??
    staffList[0];

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);

  const initials = getInitials(profile.name);
  const primaryAdmin = staffList.find((s) => s.name === primaryAdminName);

  return (
    <div className="print-sheet min-h-[calc(100vh-52px)] flex flex-col max-w-[430px] mx-auto pb-24">
      {/* Header Atas */}
      <header className="no-print px-gutter-md py-gutter-md bg-light-surface-container-lowest border-b border-light-outline-variant flex items-center justify-between gap-gutter-sm sticky top-0 z-10">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-xs flex items-center justify-center shrink-0">
            <SchoolLogo />
          </div>
          <div className="flex flex-col">
            <h1 className="font-headline text-headline-sm text-light-on-surface">Profil Saya</h1>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              SDIT Al Izzah Pohuwato
            </span>
          </div>
        </div>

        <span
          role="status"
          className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container shrink-0"
        >
          <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
            verified
          </span>
          <span className="font-body text-label-sm">
            {isGoogleAuth ? 'Google Aktif' : 'Aktif'}
          </span>
        </span>
      </header>

      {/* Konten Profil */}
      <main className="flex-1 px-gutter-md py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Kartu Identitas Utama */}
        <ScrollReveal>
          <article className="no-print bg-light-surface-container-lowest text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col items-center text-center gap-gutter-sm">
            <div className="w-16 h-16 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center">
              <span className="font-headline text-headline-md">{initials}</span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-sm text-light-on-surface">{profile.name}</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {profile.role} • {profile.unit}
              </p>
            </div>
            <div className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant">
              <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                {isGoogleAuth && authEmail ? authEmail : `NIY: ${profile.niy}`}
              </span>
            </div>
          </article>
        </ScrollReveal>

        {/* Kartu ID QR Digital (Ikut tercetak saat menekan Cetak Kartu Saya) */}
        <ScrollReveal delay={0.08}>
          <section className="flex flex-col gap-gutter-sm">
          <div className="no-print flex items-center justify-between gap-gutter-sm">
            <h3 className="font-headline text-title-md text-light-on-surface">
              Kartu ID QR Saya
            </h3>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-label-sm text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                print
              </span>
              <span>Cetak Kartu</span>
            </button>
          </div>

          <div className="flex justify-center overflow-x-auto py-1">
            <StaffIdCard
              staff={profile}
              orientation="landscape"
              side="front"
              showCutGuide
              scheduleConfig={scheduleConfig}
            />
          </div>
          </section>
        </ScrollReveal>

        {/* Ringkasan Kehadiran Bulan Ini */}
        <ScrollReveal delay={0.12}>
          <section className="no-print flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h3 className="font-headline text-title-md text-light-on-surface">
              Ringkasan Kehadiran
            </h3>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Data Berjalan
            </span>
          </div>

          <div className="grid grid-cols-3 gap-gutter-sm items-stretch">
            <article className="h-full bg-light-surface-container-lowest text-light-on-surface rounded-lg border border-light-outline-variant p-gutter-md flex flex-col items-center justify-center gap-gutter-xs text-center">
              <span className="font-headline text-headline-md text-light-primary tabular-nums">
                {profile.hadirCount}
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant">Hadir</span>
            </article>

            <article className="h-full bg-light-surface-container-lowest text-light-on-surface rounded-lg border border-light-outline-variant p-gutter-md flex flex-col items-center justify-center gap-gutter-xs text-center">
              <span className="font-headline text-headline-md text-warning tabular-nums">
                {profile.telatCount}
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Terlambat
              </span>
            </article>

            <article className="h-full bg-light-surface-container-lowest text-light-on-surface rounded-lg border border-light-outline-variant p-gutter-md flex flex-col items-center justify-center gap-gutter-xs text-center">
              <span className="font-headline text-headline-md text-light-on-surface-variant tabular-nums">
                {profile.izinCount}
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant">Izin</span>
            </article>
          </div>
          </section>
        </ScrollReveal>

        {/* Informasi Kepegawaian & Jadwal */}
        <ScrollReveal delay={0.16}>
          <section className="no-print flex flex-col gap-gutter-sm">
          <h3 className="font-headline text-title-md text-light-on-surface">
            Informasi Kepegawaian
          </h3>

          <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant divide-y divide-light-outline-variant">
            <div className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Unit Kerja
              </span>
              <span className="font-body text-label-lg text-light-on-surface">
                {profile.unit === 'Guru' ? 'Tenaga Pendidik (Guru)' : 'Staf Tata Usaha (TU)'}
              </span>
            </div>
            <div className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Jam Wajib Masuk
              </span>
              <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                {profile.jamMasuk}
              </span>
            </div>
            <div className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Jam Pulang
              </span>
              <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                {profile.jamPulang}
              </span>
            </div>
            <div className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Peran Akses
              </span>
              <span className="font-body text-label-lg text-light-on-surface">
                {profile.access === 'Admin Utama'
                  ? 'Admin Utama'
                  : profile.access === 'Direktur Pendidikan'
                  ? 'Direktur Pendidikan'
                  : profile.access === 'Pemantau'
                  ? 'Kepala Sekolah'
                  : 'Guru / Staf'}
              </span>
            </div>
          </div>
          </section>
        </ScrollReveal>

        {/* Akun Google & Bantuan TU */}
        <section className="no-print flex flex-col gap-gutter-sm">
          <h3 className="font-headline text-title-md text-light-on-surface">
            Akun Google &amp; Bantuan TU
          </h3>

          <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant divide-y divide-light-outline-variant overflow-hidden">
            <button
              type="button"
              onClick={() => setAccountModalOpen(true)}
              className="w-full px-gutter-md py-gutter-md flex items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low transition-colors duration-state-change text-left"
            >
              <span className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-title-md text-light-on-surface-variant"
                  aria-hidden="true"
                >
                  verified_user
                </span>
                <span className="font-body text-body-md text-light-on-surface">
                  Info Akun Google &amp; Keamanan
                </span>
              </span>
              <span
                className="material-symbols-outlined text-title-md text-light-on-surface-variant"
                aria-hidden="true"
              >
                chevron_right
              </span>
            </button>

            <button
              type="button"
              onClick={() => setContactModalOpen(true)}
              className="w-full px-gutter-md py-gutter-md flex items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low transition-colors duration-state-change text-left"
            >
              <span className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-title-md text-light-on-surface-variant"
                  aria-hidden="true"
                >
                  support_agent
                </span>
                <span className="font-body text-body-md text-light-on-surface">
                  Hubungi Admin Tata Usaha
                </span>
              </span>
              <span
                className="material-symbols-outlined text-title-md text-light-on-surface-variant"
                aria-hidden="true"
              >
                chevron_right
              </span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="w-full px-gutter-md py-gutter-md flex items-center justify-between gap-gutter-sm hover:bg-light-error-container transition-colors duration-state-change text-left"
            >
              <span className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-title-md text-light-error"
                  aria-hidden="true"
                >
                  logout
                </span>
                <span className="font-body text-label-lg text-light-error">
                  Keluar dari Akun
                </span>
              </span>
            </button>
          </div>
        </section>
      </main>

      {/* Modal Info Akun Google & Keamanan */}
      <AnimatePresence>
        {accountModalOpen && (
          <motion.div
            key="account-modal-backdrop"
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="no-print fixed inset-0 z-50 bg-light-inverse-surface/60 backdrop-blur-[2px] flex items-center justify-center p-gutter-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-modal-title"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant p-gutter-lg max-w-sm w-full shadow-lg flex flex-col gap-gutter-md"
            >
              <div className="flex items-center justify-between">
                <h4
                  id="account-modal-title"
                  className="font-headline text-headline-sm text-light-on-surface"
                >
                  Akun Google &amp; Keamanan
                </h4>
                <button
                  type="button"
                  onClick={() => setAccountModalOpen(false)}
                  className="text-light-on-surface-variant hover:text-light-on-surface"
                  aria-label="Tutup"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  Metode Masuk Saat Ini
                </span>
                <span className="font-body text-title-md text-light-on-surface">
                  {isGoogleAuth ? 'Akun Google Terverifikasi' : 'Username & NIP Sekolah'}
                </span>
                {isGoogleAuth && authEmail && (
                  <span className="font-mono text-mono-sm text-light-primary break-all">
                    {authEmail}
                  </span>
                )}
              </div>

              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                {isGoogleAuth
                  ? 'Kata sandi dan verifikasi dua langkah dikelola langsung melalui pengaturan keamanan Akun Google Anda.'
                  : 'Perubahan data NIP, username, atau pemulihan akun dilakukan melalui Operator Sekolah (Tata Usaha).'}
              </p>

              <button
                type="button"
                onClick={() => setAccountModalOpen(false)}
                className="min-h-[44px] w-full rounded-md bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
              >
                Mengerti
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Hubungi Admin TU */}
      <AnimatePresence>
        {contactModalOpen && (
          <motion.div
            key="contact-modal-backdrop"
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="no-print fixed inset-0 z-50 bg-light-inverse-surface/60 backdrop-blur-[2px] flex items-center justify-center p-gutter-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-modal-title"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant p-gutter-lg max-w-sm w-full shadow-lg flex flex-col gap-gutter-md"
            >
              <div className="flex items-center justify-between">
                <h4
                  id="contact-modal-title"
                  className="font-headline text-headline-sm text-light-on-surface"
                >
                  Kontak Admin Tata Usaha
                </h4>
                <button
                  type="button"
                  onClick={() => setContactModalOpen(false)}
                  className="text-light-on-surface-variant hover:text-light-on-surface"
                  aria-label="Tutup"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-xs">
                <span className="font-body text-title-md text-light-on-surface">
                  {primaryAdmin?.name ?? primaryAdminName}
                </span>
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  {primaryAdmin?.role ?? 'Operator Sekolah (Dapodik & TU)'}
                </span>
                <span className="font-body text-body-md text-light-on-surface-variant pt-gutter-xs">
                  {primaryAdmin && primaryAdmin.phone && primaryAdmin.phone !== '—'
                    ? `WhatsApp: ${primaryAdmin.phone}`
                    : 'Silakan temui Operator Sekolah di ruang Tata Usaha untuk bantuan akun & kartu QR.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setContactModalOpen(false)}
                className="min-h-[44px] w-full rounded-md bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
              >
                Tutup
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <MobileBottomNav activeScreen="profil" onNavigate={onNavigate} />
    </div>
  );
}
