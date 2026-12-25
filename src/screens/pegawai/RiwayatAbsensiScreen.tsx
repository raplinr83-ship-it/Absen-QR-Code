import { AnimatePresence, motion } from 'framer-motion';
import { FormEvent, useState } from 'react';
import { panelCollapseVariants } from '../../components/motion';
import { SchoolLogo } from '../../components/SchoolLogo';
import { ScrollReveal } from '../../components/ScrollReveal';
import { useAttendance } from '../../context/AttendanceContext';
import { LeaveRecord, PegawaiScreen } from '../../types';
import { MobileBottomNav } from './MobileBottomNav';

interface RiwayatAbsensiScreenProps {
  onNavigate: (screen: PegawaiScreen) => void;
}

export function RiwayatAbsensiScreen({ onNavigate }: RiwayatAbsensiScreenProps) {
  const { personalHistory, currentUser, leaveRecords, addLeaveRecord } = useAttendance();
  const [statusFilter, setStatusFilter] = useState<'semua' | 'Tepat Waktu' | 'Terlambat'>('semua');
  const [formOpen, setFormOpen] = useState(false);
  const [leaveType, setLeaveType] = useState<LeaveRecord['type']>('Izin Sakit');
  const [leaveDate, setLeaveDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [leaveNote, setLeaveNote] = useState('');
  const [submitNotice, setSubmitNotice] = useState(false);

  const filtered = personalHistory.filter(
    (item) => statusFilter === 'semua' || item.status === statusFilter
  );

  const myLeaves = leaveRecords.filter((item) =>
    currentUser ? item.name.toLowerCase().includes(currentUser.name.toLowerCase()) : false
  );

  const handleSubmitLeave = (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser || !leaveNote.trim()) return;
    const formattedDate = leaveDate
      ? new Intl.DateTimeFormat('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(new Date(`${leaveDate}T08:00:00`))
      : undefined;

    addLeaveRecord(currentUser.name, leaveType, leaveNote, {
      dateLabel: formattedDate,
      status: 'Menunggu',
      unit: currentUser.unit,
    });
    setLeaveNote('');
    setLeaveType('Izin Sakit');
    setFormOpen(false);
    setSubmitNotice(true);
    setTimeout(() => setSubmitNotice(false), 3500);
  };

  const hadirTotal = currentUser?.hadirCount ?? 18;
  const telatTotal = currentUser?.telatCount ?? 1;
  const izinTotal = currentUser?.izinCount ?? 0;

  return (
    <div className="min-h-[calc(100vh-52px)] flex flex-col max-w-[430px] mx-auto pb-24">
      {/* Header Atas */}
      <header className="px-gutter-md py-gutter-md bg-light-surface-container-lowest border-b border-light-outline-variant flex items-center justify-between gap-gutter-sm sticky top-0 z-10">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-xs flex items-center justify-center shrink-0">
            <SchoolLogo />
          </div>
          <div className="flex flex-col">
            <h1 className="font-headline text-headline-sm text-light-on-surface">
              Riwayat Absensi
            </h1>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              SDIT Al Izzah Pohuwato
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-on-surface shrink-0">
          <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
            calendar_month
          </span>
          <span className="font-body text-label-sm">Des 2026</span>
        </span>
      </header>

      {/* Konten Utama */}
      <main className="flex-1 px-gutter-md py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Ringkasan Bulan Berjalan */}
        <ScrollReveal>
          <section className="grid grid-cols-3 gap-gutter-sm items-stretch">
          <article className="h-full bg-light-surface-container-lowest text-light-on-surface rounded-lg border border-light-outline-variant p-gutter-md flex flex-col items-center justify-center gap-gutter-xs text-center">
            <span className="font-headline text-headline-md text-light-primary tabular-nums">
              {hadirTotal}
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant">Hadir</span>
          </article>

          <article className="h-full bg-light-surface-container-lowest text-light-on-surface rounded-lg border border-light-outline-variant p-gutter-md flex flex-col items-center justify-center gap-gutter-xs text-center">
            <span className="font-headline text-headline-md text-warning tabular-nums">
              {telatTotal}
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Terlambat
            </span>
          </article>

          <article className="h-full bg-light-surface-container-lowest text-light-on-surface rounded-lg border border-light-outline-variant p-gutter-md flex flex-col items-center justify-center gap-gutter-xs text-center">
            <span className="font-headline text-headline-md text-light-on-surface-variant tabular-nums">
              {izinTotal}
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant">Izin</span>
          </article>
          </section>
        </ScrollReveal>

        {/* Pengajuan Izin / Sakit / Tugas Dinas oleh Guru */}
        <section className="flex flex-col gap-gutter-sm">
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => setFormOpen((o) => !o)}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-lg bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {formOpen ? 'close' : 'post_add'}
            </span>
            <span>{formOpen ? 'Tutup Form Pengajuan' : 'Ajukan Izin / Tugas Dinas'}</span>
          </motion.button>

          {submitNotice && (
            <p className="font-body text-label-sm text-success text-center">
              Pengajuan izin berhasil dikirim dan menunggu persetujuan TU / Kepala Sekolah.
            </p>
          )}

          <AnimatePresence initial={false}>
            {formOpen && (
              <motion.form
                key="teacher-leave-form"
                variants={panelCollapseVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                onSubmit={handleSubmitLeave}
                className="overflow-hidden"
              >
                <div className="bg-light-surface-container-lowest border border-light-primary rounded-xl p-gutter-md flex flex-col gap-gutter-sm">
                  <h2 className="font-headline text-title-md text-light-on-surface">
                    Form Pengajuan Izin Pegawai
                  </h2>

                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <div className="flex flex-col gap-gutter-xs">
                      <label
                        htmlFor="teacher-leave-type"
                        className="font-body text-label-sm text-light-on-surface-variant"
                      >
                        Jenis
                      </label>
                      <select
                        id="teacher-leave-type"
                        value={leaveType}
                        onChange={(e) => setLeaveType(e.target.value as LeaveRecord['type'])}
                        className="min-h-[42px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
                      >
                        <option value="Izin Sakit">Izin Sakit</option>
                        <option value="Izin Pribadi">Izin Pribadi</option>
                        <option value="Tugas Dinas">Tugas Dinas</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <label
                        htmlFor="teacher-leave-date"
                        className="font-body text-label-sm text-light-on-surface-variant"
                      >
                        Tanggal
                      </label>
                      <input
                        id="teacher-leave-date"
                        type="date"
                        required
                        value={leaveDate}
                        onChange={(e) => setLeaveDate(e.target.value)}
                        className="min-h-[42px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="teacher-leave-note"
                      className="font-body text-label-sm text-light-on-surface-variant"
                    >
                      Keterangan / Alasan
                    </label>
                    <textarea
                      id="teacher-leave-note"
                      rows={2}
                      required
                      value={leaveNote}
                      onChange={(e) => setLeaveNote(e.target.value)}
                      placeholder="Contoh: Istirahat karena demam / rapat KKG di kecamatan"
                      className="px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="min-h-[42px] w-full rounded-md bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
                  >
                    Kirim Pengajuan
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {myLeaves.length > 0 && (
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Status Pengajuan Saya
              </span>
              {myLeaves.map((leave) => {
                const status = leave.status ?? 'Disetujui';
                const statusClass =
                  status === 'Disetujui'
                    ? 'bg-success-container text-on-success-container'
                    : status === 'Ditolak'
                    ? 'bg-light-error-container text-light-on-error-container'
                    : 'bg-warning-container text-on-warning-container';
                return (
                  <article
                    key={leave.id}
                    className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-xs"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-body text-label-lg text-light-on-surface">
                        {leave.type}
                        {leave.dateLabel ? ` · ${leave.dateLabel}` : ''}
                      </span>
                      <span
                        className={`px-gutter-sm py-gutter-xs rounded-full font-body text-label-sm whitespace-nowrap ${statusClass}`}
                      >
                        {status}
                      </span>
                    </div>
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      {leave.note}
                    </span>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Filter Status & Periode */}
        <section className="flex items-center justify-between gap-gutter-sm">
          <div
            className="inline-flex p-gutter-xs rounded-lg bg-light-surface-container border border-light-outline-variant"
            role="group"
            aria-label="Filter status kehadiran"
          >
            {(['semua', 'Tepat Waktu', 'Terlambat'] as const).map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-gutter-sm py-gutter-xs rounded-md font-body text-label-sm whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                    active
                      ? 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {status === 'semua' ? 'Semua' : status}
                </button>
              );
            })}
          </div>

          <span className="font-body text-label-sm text-light-on-surface-variant whitespace-nowrap">
            19 Hari Kerja
          </span>
        </section>

        {/* Daftar Riwayat Harian */}
        <section className="flex flex-col gap-gutter-sm">
          {filtered.length === 0 ? (
            <div className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant p-gutter-lg text-center">
              <p className="font-body text-body-md text-light-on-surface-variant">
                Tidak ada riwayat absensi untuk filter ini.
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const isLate = item.status === 'Terlambat';
              const badgeClass = isLate
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-success-container text-on-success-container';
              const iconName = isLate ? 'schedule' : 'check_circle';

              return (
                <ScrollReveal key={item.id} delay={0.04}>
                  <article className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-body text-title-md text-light-on-surface">
                        {item.date}
                      </span>
                      <span
                        className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full whitespace-nowrap ${badgeClass}`}
                      >
                        <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
                          {iconName}
                        </span>
                        <span className="font-body text-label-sm">{item.status}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant">
                      <div className="flex flex-col">
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          Absen Masuk
                        </span>
                        <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                          {item.masuk}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          Absen Pulang
                        </span>
                        <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                          {item.pulang}
                        </span>
                      </div>
                    </div>
                  </article>
                </ScrollReveal>
              );
            })
          )}
        </section>
      </main>

      <MobileBottomNav activeScreen="riwayat" onNavigate={onNavigate} />
    </div>
  );
}
