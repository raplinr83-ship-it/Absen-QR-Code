import { AnimatePresence, motion } from 'framer-motion';
import { FormEvent, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { panelCollapseVariants, SMOOTH_EASE, SMOOTH_SPRING } from '../components/motion';
import { ParallaxLayer } from '../components/ParallaxLayer';
import { SchoolLogo } from '../components/SchoolLogo';
import { ScrollReveal } from '../components/ScrollReveal';
import { useAttendance } from '../context/AttendanceContext';
import { LeaveRecord, UnitKerja } from '../types';
import { downloadRecapCsv } from '../utils/exportRecapCsv';

interface DashboardAdminScreenProps {
  onOpenKelola: () => void;
  onOpenCetakKartu: () => void;
}

export function DashboardAdminScreen({
  onOpenKelola,
  onOpenCetakKartu,
}: DashboardAdminScreenProps) {
  const {
    staffList,
    kioskLogs,
    leaveRecords,
    addLeaveRecord,
    updateLeaveStatus,
    primaryAdminName,
    currentUser,
  } = useAttendance();

  const [period, setPeriod] = useState<'des2026' | 'nov2026' | 'okt2026'>('des2026');
  const [leaveFormOpen, setLeaveFormOpen] = useState(false);
  const [leaveName, setLeaveName] = useState('');
  const [leaveType, setLeaveType] = useState<LeaveRecord['type']>('Tugas Dinas');
  const [leaveNote, setLeaveNote] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState<'semua' | UnitKerja>('semua');

  const guruList = staffList.filter((s) => s.unit === 'Guru');
  const tuList = staffList.filter((s) => s.unit === 'Tata Usaha');
  const yayasanList = staffList.filter((s) => s.unit === 'Yayasan');
  const totalStaff = staffList.length;

  const hadirTodayCount = staffList.filter(
    (s) => s.todayStatus === 'Tepat Waktu' || s.todayStatus === 'Terlambat'
  ).length;
  const totalHadirSum = staffList.reduce((acc, s) => acc + s.hadirCount, 0);
  const totalTelatSum = staffList.reduce((acc, s) => acc + s.telatCount, 0);
  const totalIzinSum = staffList.reduce((acc, s) => acc + s.izinCount, 0);
  const totalPossible = totalHadirSum + totalIzinSum;
  const kpiRateValue = totalPossible > 0 ? (totalHadirSum / totalPossible) * 100 : 0;
  const kpiRate = `${kpiRateValue.toFixed(1)}%`;
  const kpiLate = String(totalTelatSum);
  const pendingLeaves = leaveRecords.filter((l) => l.status === 'Menunggu').length;

  const calcUnitRate = (items: typeof staffList) => {
    const hadir = items.reduce((a, s) => a + s.hadirCount, 0);
    const izin = items.reduce((a, s) => a + s.izinCount, 0);
    const denom = hadir + izin;
    return denom > 0 ? (hadir / denom) * 100 : 0;
  };
  const guruRate = calcUnitRate(guruList);
  const tuRate = calcUnitRate(tuList);

  const periodLabel =
    period === 'des2026'
      ? 'Desember 2026 (Berjalan)'
      : period === 'nov2026'
      ? 'November 2026'
      : 'Oktober 2026';

  const chartData = [
    {
      label: 'Guru',
      hadir: guruList.filter((s) => s.todayStatus === 'Tepat Waktu').length,
      telat: guruList.filter((s) => s.todayStatus === 'Terlambat').length,
      izin: guruList.filter(
        (s) =>
          s.todayStatus === 'Tugas Dinas' ||
          s.todayStatus === 'Izin Sakit' ||
          s.todayStatus === 'Izin Pribadi'
      ).length,
    },
    {
      label: 'Tata Usaha',
      hadir: tuList.filter((s) => s.todayStatus === 'Tepat Waktu').length,
      telat: tuList.filter((s) => s.todayStatus === 'Terlambat').length,
      izin: tuList.filter(
        (s) =>
          s.todayStatus === 'Tugas Dinas' ||
          s.todayStatus === 'Izin Sakit' ||
          s.todayStatus === 'Izin Pribadi'
      ).length,
    },
    ...(yayasanList.length > 0
      ? [
          {
            label: 'Yayasan',
            hadir: yayasanList.filter((s) => s.todayStatus === 'Tepat Waktu').length,
            telat: yayasanList.filter((s) => s.todayStatus === 'Terlambat').length,
            izin: yayasanList.filter(
              (s) =>
                s.todayStatus === 'Tugas Dinas' ||
                s.todayStatus === 'Izin Sakit' ||
                s.todayStatus === 'Izin Pribadi'
            ).length,
          },
        ]
      : []),
    {
      label: 'Log Scan Aktif',
      hadir: kioskLogs.filter((l) => l.status === 'Tepat Waktu').length,
      telat: kioskLogs.filter((l) => l.status === 'Terlambat').length,
      izin: leaveRecords.filter((l) => l.status !== 'Ditolak').length,
    },
  ];

  const filteredStaff = staffList.filter((item) => {
    const matchUnit = unitFilter === 'semua' || item.unit === unitFilter;
    const q = searchQuery.toLowerCase();
    const matchQuery =
      item.name.toLowerCase().includes(q) ||
      item.niy.toLowerCase().includes(q) ||
      item.role.toLowerCase().includes(q);
    return matchUnit && matchQuery;
  });

  const handleAddLeave = (e: FormEvent) => {
    e.preventDefault();
    if (!leaveName.trim() || !leaveNote.trim()) return;
    addLeaveRecord(leaveName, leaveType, leaveNote);
    setLeaveName('');
    setLeaveNote('');
    setLeaveType('Tugas Dinas');
    setLeaveFormOpen(false);
  };

  return (
    <div className="min-h-[calc(100vh-52px)] flex flex-col max-w-[1360px] mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg gap-gutter-lg">
      {/* Kop Laporan Resmi (Hanya muncul saat Cetak / Simpan PDF) */}
      <div className="print-only border-b-2 border-light-on-surface pb-4 mb-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 shrink-0">
              <SchoolLogo />
            </div>
            <div>
              <h1 className="font-headline text-headline-md text-light-on-surface">
                SDIT Al Izzah Pohuwato
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Laporan Rekapitulasi Presensi QR Code Guru &amp; Tata Usaha
              </p>
            </div>
          </div>
          <div className="text-right font-body text-label-sm text-light-on-surface-variant">
            <p className="text-light-on-surface font-semibold">Periode: {periodLabel}</p>
            <p>Lokasi Kiosk: Dewan Guru</p>
          </div>
        </div>
      </div>

      {/* Header Dashboard Admin TU & Kepala Sekolah */}
      <header className="no-print bg-light-surface-container-lowest border border-light-outline-variant rounded-xl px-gutter-lg py-gutter-md flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-xs flex items-center justify-center shrink-0">
            <SchoolLogo />
          </div>
          <div className="flex flex-col">
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Dashboard Rekap Admin TU
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-balance">
              SDIT Al Izzah Pohuwato • Monitoring Kepala Sekolah &amp; Tata Usaha
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          {/* Pemilih Periode */}
          <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-[44px] rounded-md bg-light-surface-container-low border border-light-outline-variant">
            <span
              className="material-symbols-outlined text-title-md text-light-on-surface-variant"
              aria-hidden="true"
            >
              calendar_month
            </span>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as 'des2026' | 'nov2026' | 'okt2026')}
              aria-label="Pilih periode rekap"
              className="bg-transparent border-none p-0 pr-gutter-sm font-body text-label-lg text-light-on-surface focus:outline-none focus:ring-0"
            >
              <option value="des2026">Desember 2026 (1–15 Des)</option>
              <option value="nov2026">November 2026 (Penuh)</option>
              <option value="okt2026">Oktober 2026 (Penuh)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              picture_as_pdf
            </span>
            <span>Cetak PDF</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const label =
                period === 'des2026'
                  ? 'Desember-2026'
                  : period === 'nov2026'
                  ? 'November-2026'
                  : 'Oktober-2026';
              downloadRecapCsv(staffList, label);
            }}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              download
            </span>
            <span>Unduh CSV</span>
          </button>

          <button
            type="button"
            onClick={onOpenCetakKartu}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              badge
            </span>
            <span>Cetak Kartu ID</span>
          </button>

          {currentUser?.access === 'Admin Utama' && (
            <button
              type="button"
              onClick={onOpenKelola}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change hover:bg-light-surface-container"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                manage_accounts
              </span>
              <span>Kelola Guru &amp; Admin</span>
            </button>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setLeaveFormOpen((o) => !o)}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded-md bg-light-primary text-light-on-primary font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              post_add
            </span>
            <span>Catat Izin / Dinas</span>
          </motion.button>
        </div>
      </header>

      {/* 4 Kartu Metrik Utama */}
      <ScrollReveal>
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
        <article className="hover-card h-full bg-light-surface-container-lowest text-light-on-surface rounded-lg border border-light-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Tingkat Kehadiran
            </span>
            <span
              className="material-symbols-outlined text-title-md text-light-primary"
              aria-hidden="true"
            >
              trending_up
            </span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-headline text-headline-lg-mobile sm:text-headline-lg text-light-primary tabular-nums">
              {kpiRate}
            </span>
            <span className="font-body text-label-sm text-success">
              {totalHadirSum} hadir tercatat
            </span>
          </div>
        </article>

        <article className="hover-card h-full bg-light-surface-container-lowest text-light-on-surface rounded-lg border border-light-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Hadir Hari Ini
            </span>
            <span
              className="material-symbols-outlined text-title-md text-success"
              aria-hidden="true"
            >
              check_circle
            </span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-headline text-headline-lg-mobile sm:text-headline-lg text-light-on-surface tabular-nums">
              {hadirTodayCount} / {totalStaff}
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              {guruList.length} Guru • {tuList.length} TU
              {yayasanList.length > 0 ? ` • ${yayasanList.length} Yayasan` : ''}
            </span>
          </div>
        </article>

        <article className="hover-card h-full bg-light-surface-container-lowest text-light-on-surface rounded-lg border border-light-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Keterlambatan
            </span>
            <span
              className="material-symbols-outlined text-title-md text-warning"
              aria-hidden="true"
            >
              schedule
            </span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-headline text-headline-lg-mobile sm:text-headline-lg text-warning tabular-nums">
              {kpiLate}
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Total bulan ini
            </span>
          </div>
        </article>

        <article className="hover-card h-full bg-light-surface-container-lowest text-light-on-surface rounded-lg border border-light-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Izin &amp; Tugas Dinas
            </span>
            <span
              className="material-symbols-outlined text-title-md text-light-on-surface-variant"
              aria-hidden="true"
            >
              assignment
            </span>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-headline text-headline-lg-mobile sm:text-headline-lg text-light-on-surface tabular-nums">
              {leaveRecords.length}
            </span>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              {pendingLeaves > 0 ? `${pendingLeaves} menunggu` : 'Semua diproses'}
            </span>
          </div>
        </article>
        </section>
      </ScrollReveal>

      {/* Grafik Tren Kehadiran */}
      <ParallaxLayer offset={16}>
        <ScrollReveal delay={0.08}>
          <section className="no-print bg-light-surface-container-lowest text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-xs">
          <div>
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Grafik Kehadiran ({periodLabel})
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Perbandingan jumlah pegawai hadir tepat waktu, terlambat, dan izin/dinas.
            </p>
          </div>
        </div>

        <div className="w-full h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E0E5D2" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#43493B', fontSize: 12 }} axisLine={{ stroke: '#C4C9B7' }} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: '#43493B', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#C4C9B7',
                  borderRadius: '8px',
                  fontSize: '13px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <Bar dataKey="hadir" name="Tepat Waktu" fill="#2A4900" radius={[4, 4, 0, 0]} maxBarSize={38} />
              <Bar dataKey="telat" name="Terlambat" fill="#B45309" radius={[4, 4, 0, 0]} maxBarSize={38} />
              <Bar dataKey="izin" name="Izin / Dinas" fill="#74796A" radius={[4, 4, 0, 0]} maxBarSize={38} />
            </BarChart>
          </ResponsiveContainer>
        </div>
          </section>
        </ScrollReveal>
      </ParallaxLayer>

      {/* Form Cepat Catat Izin / Dinas */}
      <AnimatePresence initial={false}>
        {leaveFormOpen && (
          <motion.section
            key="leave-form-panel"
            variants={panelCollapseVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="overflow-hidden"
          >
            <div className="bg-light-surface-container-lowest border border-light-primary rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Catat Izin atau Tugas Dinas Baru
                </h2>
            <button
              type="button"
              onClick={() => setLeaveFormOpen(false)}
              aria-label="Tutup form"
              className="text-light-on-surface-variant hover:text-light-on-surface"
            >
              <span className="material-symbols-outlined text-headline-sm">close</span>
            </button>
          </div>
          <form
            onSubmit={handleAddLeave}
            className="grid grid-cols-1 md:grid-cols-4 gap-gutter-md items-end"
          >
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="leave-name"
                className="font-body text-label-sm text-light-on-surface-variant"
              >
                Nama Guru / Staf TU
              </label>
              <input
                id="leave-name"
                type="text"
                required
                value={leaveName}
                onChange={(e) => setLeaveName(e.target.value)}
                placeholder="Contoh: Ustadz Hendra Pakaya"
                className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="leave-type"
                className="font-body text-label-sm text-light-on-surface-variant"
              >
                Jenis Keterangan
              </label>
              <select
                id="leave-type"
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value as LeaveRecord['type'])}
                className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
              >
                <option value="Tugas Dinas">Tugas Dinas</option>
                <option value="Izin Sakit">Izin Sakit</option>
                <option value="Izin Pribadi">Izin Pribadi</option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="leave-note"
                className="font-body text-label-sm text-light-on-surface-variant"
              >
                Keterangan Singkat
              </label>
              <input
                id="leave-note"
                type="text"
                required
                value={leaveNote}
                onChange={(e) => setLeaveNote(e.target.value)}
                placeholder="Rapat KKG Kecamatan"
                className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-gutter-lg rounded-md bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
            >
              Simpan Catatan
            </button>
          </form>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Konten Utama: 8/12 Tabel Rekap Pegawai + 4/12 Ringkasan Unit & Izin */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start flex-1">
        {/* Tabel Rekap Kehadiran Guru & TU */}
        <section className="lg:col-span-8">
          <ScrollReveal delay={0.05}>
            <article className="bg-light-surface-container-lowest text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Rekapitulasi Kehadiran Pegawai
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Data akumulasi kehadiran dari 19 hari kerja berjalan.
                </p>
              </div>

              {/* Pencarian & Filter Unit */}
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <div className="relative">
                  <span
                    className="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    search
                  </span>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama atau NIY..."
                    aria-label="Cari nama atau NIY"
                    className="min-h-[40px] pl-10 pr-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>

                <div
                  className="inline-flex p-gutter-xs rounded-lg bg-light-surface-container border border-light-outline-variant"
                  role="group"
                  aria-label="Filter unit kerja"
                >
                  {(['semua', 'Guru', 'Tata Usaha', 'Yayasan'] as const).map((unit) => {
                    const active = unitFilter === unit;
                    return (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => setUnitFilter(unit)}
                        className={`relative px-gutter-sm py-gutter-xs rounded-md font-body text-label-sm whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                          active
                            ? 'text-light-on-surface'
                            : 'text-light-on-surface-variant hover:text-light-on-surface'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="admin-rekap-unit-pill"
                            transition={SMOOTH_SPRING}
                            className="absolute inset-0 rounded-md bg-light-surface-container-lowest border border-light-outline-variant z-0"
                          />
                        )}
                        <span className="relative z-10">{unit === 'semua' ? 'Semua' : unit}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </header>

            <div className="w-full overflow-x-auto rounded-lg border border-light-outline-variant">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th scope="col" className="px-gutter-md py-gutter-sm">
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Nama &amp; Jabatan
                      </span>
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm whitespace-nowrap">
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Unit
                      </span>
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-md py-gutter-sm text-center whitespace-nowrap"
                    >
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Hadir
                      </span>
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-md py-gutter-sm text-center whitespace-nowrap"
                    >
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Telat
                      </span>
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm whitespace-nowrap">
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Scan Terakhir
                      </span>
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-md py-gutter-sm text-right whitespace-nowrap"
                    >
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Status Hari Ini
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-gutter-md py-gutter-lg text-center font-body text-body-md text-light-on-surface-variant"
                      >
                        Tidak ada data pegawai yang cocok dengan pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((item) => {
                      let badgeClass = 'bg-success-container text-on-success-container';
                      let icon = 'check_circle';
                      if (item.todayStatus === 'Terlambat') {
                        badgeClass = 'bg-warning-container text-on-warning-container';
                        icon = 'schedule';
                      } else if (
                        item.todayStatus === 'Tugas Dinas' ||
                        item.todayStatus === 'Izin Sakit' ||
                        item.todayStatus === 'Izin Pribadi'
                      ) {
                        badgeClass = 'bg-light-surface-container text-light-on-surface';
                        icon = 'assignment';
                      } else if (item.todayStatus === 'Belum Absen') {
                        badgeClass = 'bg-light-error-container text-light-on-error-container';
                        icon = 'hourglass_top';
                      }

                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                        >
                          <td className="px-gutter-md py-gutter-sm">
                            <div className="flex flex-col">
                              <span className="font-body text-title-md text-light-on-surface">
                                {item.name}
                              </span>
                              <span className="font-body text-label-sm text-light-on-surface-variant">
                                {item.role}
                              </span>
                            </div>
                          </td>
                          <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                            <span className="font-body text-body-md text-light-on-surface-variant">
                              {item.unit}
                            </span>
                          </td>
                          <td className="px-gutter-md py-gutter-sm text-center whitespace-nowrap">
                            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                              {item.hadirCount}/19
                            </span>
                          </td>
                          <td className="px-gutter-md py-gutter-sm text-center whitespace-nowrap">
                            <span
                              className={`font-mono text-mono-md tabular-nums ${
                                item.telatCount > 0
                                  ? 'text-warning'
                                  : 'text-light-on-surface-variant'
                              }`}
                            >
                              {item.telatCount}
                            </span>
                          </td>
                          <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                              {item.lastScan}
                            </span>
                          </td>
                          <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full whitespace-nowrap ${badgeClass}`}
                            >
                              <span
                                className="material-symbols-outlined text-label-sm"
                                aria-hidden="true"
                              >
                                {icon}
                              </span>
                              <span className="font-body text-label-sm">{item.todayStatus}</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            </article>
          </ScrollReveal>
        </section>

        {/* Kolom Kanan: Perbandingan Unit & Daftar Izin/Dinas */}
        <aside className="lg:col-span-4">
          <ParallaxLayer offset={24} className="flex flex-col gap-gutter-lg">
          {/* Ringkasan Persentase per Unit */}
          <ScrollReveal delay={0.1}>
            <article className="bg-light-surface-container-lowest text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Kedisiplinan per Unit
            </h2>

            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-label-lg text-light-on-surface">
                    Tenaga Pendidik (Guru)
                  </span>
                  <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                    {guruRate.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: Math.max(0, Math.min(1, guruRate / 100)) }}
                    transition={{ duration: 0.55, ease: SMOOTH_EASE }}
                    style={{ transformOrigin: '0% 50%' }}
                    className="w-full h-full bg-light-primary rounded-full"
                  />
                </div>
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  {guruList.length} Guru terdaftar •{' '}
                  {guruList.filter((s) => s.todayStatus === 'Tepat Waktu' || s.todayStatus === 'Terlambat').length}{' '}
                  hadir hari ini
                </span>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-label-lg text-light-on-surface">
                    Staf Tata Usaha (TU)
                  </span>
                  <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                    {tuRate.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: Math.max(0, Math.min(1, tuRate / 100)) }}
                    transition={{ duration: 0.55, delay: 0.08, ease: SMOOTH_EASE }}
                    style={{ transformOrigin: '0% 50%' }}
                    className="w-full h-full bg-light-primary-container rounded-full"
                  />
                </div>
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  {tuList.length} Staf TU terdaftar •{' '}
                  {tuList.filter((s) => s.todayStatus === 'Tepat Waktu' || s.todayStatus === 'Terlambat').length}{' '}
                  hadir hari ini
                </span>
              </div>
            </div>
            </article>
          </ScrollReveal>

          {/* Daftar Izin & Tugas Dinas */}
          <ScrollReveal delay={0.16}>
            <article className="bg-light-surface-container-lowest text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Izin &amp; Tugas Dinas
              </h2>
              <span className="inline-flex items-center justify-center px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-on-surface font-mono text-mono-sm tabular-nums">
                {leaveRecords.length}
              </span>
            </div>

            <ul className="flex flex-col divide-y divide-light-outline-variant">
              {leaveRecords.map((item) => {
                const status = item.status ?? 'Disetujui';
                const statusBadge =
                  status === 'Disetujui'
                    ? 'bg-success-container text-on-success-container'
                    : status === 'Ditolak'
                    ? 'bg-light-error-container text-light-on-error-container'
                    : 'bg-warning-container text-on-warning-container';

                return (
                  <li key={item.id} className="py-gutter-sm flex flex-col gap-gutter-xs">
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <div className="flex flex-col min-w-0">
                        <span className="font-body text-label-lg text-light-on-surface">
                          {item.name}
                        </span>
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          {item.type}
                          {item.dateLabel ? ` · ${item.dateLabel}` : ''}
                        </span>
                      </div>
                      <span
                        className={`px-gutter-sm py-gutter-xs rounded-full font-body text-label-sm whitespace-nowrap shrink-0 ${statusBadge}`}
                      >
                        {status}
                      </span>
                    </div>
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      {item.note}
                    </span>

                    {status === 'Menunggu' && (
                      <div className="no-print flex items-center gap-gutter-xs pt-gutter-xs">
                        <button
                          type="button"
                          onClick={() => updateLeaveStatus(item.id, 'Disetujui')}
                          className="flex-1 min-h-[34px] px-gutter-sm rounded-md bg-light-primary text-light-on-primary font-body text-label-sm hover:bg-light-primary-container transition-colors duration-state-change"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => updateLeaveStatus(item.id, 'Ditolak')}
                          className="flex-1 min-h-[34px] px-gutter-sm rounded-md bg-light-surface-container-lowest text-light-error border border-light-outline-variant font-body text-label-sm hover:bg-light-error-container transition-colors duration-state-change"
                        >
                          Tolak
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            </article>
          </ScrollReveal>
          </ParallaxLayer>
        </aside>
      </main>

      {/* Blok Tanda Tangan Resmi (Hanya muncul saat Cetak / Simpan PDF) */}
      <div className="print-only mt-12 pt-6 border-t border-light-outline-variant">
        <div className="grid grid-cols-2 gap-8 text-center font-body text-body-md text-light-on-surface">
          <div>
            <p className="text-light-on-surface-variant">Mengetahui,</p>
            <p className="font-semibold">Kepala Sekolah SDIT Al Izzah Pohuwato</p>
            <div className="h-16" />
            <p className="font-semibold underline">Ustadz Ahmad Fauzi, S.Pd.I</p>
            <p className="text-label-sm text-light-on-surface-variant">NIY: 19840210 201201 1 001</p>
          </div>
          <div>
            <p className="text-light-on-surface-variant">Pohuwato, {new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}</p>
            <p className="font-semibold">Admin Utama / Operator Sekolah</p>
            <div className="h-16" />
            <p className="font-semibold underline">{primaryAdminName}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
