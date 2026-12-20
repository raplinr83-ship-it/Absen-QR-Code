import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { panelCollapseVariants, SMOOTH_EASE } from '../components/motion';
import { SchoolLogo } from '../components/SchoolLogo';
import { StaffIdCard } from '../components/StaffIdCard';
import { useAttendance } from '../context/AttendanceContext';
import { AppPortal } from '../types';
import { downloadRecapCsv } from '../utils/exportRecapCsv';

const GUIDE_STORAGE_KEY = 'alizzah_panduan_progress_v1';

interface GuideStep {
  id: string;
  number: string;
  title: string;
  category: 'Presensi QR' | 'Cetak Kartu' | 'Rekap Otomatis' | 'Pengaturan Admin';
  duration: string;
  targetPortal: AppPortal;
  targetLabel: string;
  script: string;
  points: string[];
  actionHint: string;
}

const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'step-kiosk',
    number: '01',
    title: 'Menampilkan Layar Kiosk QR di Dewan Guru',
    category: 'Presensi QR',
    duration: '2 menit',
    targetPortal: 'kiosk',
    targetLabel: 'Buka Kiosk QR',
    script:
      'Assalamu\'alaikum Bapak Kepala Sekolah dan rekan-rekan guru. Sistem dimulai dari layar Kiosk QR di Dewan Guru. Kode QR diperbarui otomatis setiap 45 detik sehingga tidak bisa difoto lalu dibagikan ke luar sekolah.',
    points: [
      'Tunjukkan jam waktu nyata WITA dan tombol layar penuh untuk monitor atau tablet di Dewan Guru.',
      'Ganti tab Absen Masuk dan Absen Pulang untuk memperlihatkan perubahan kode sesi AIZ-PG dan AIZ-SR.',
      'Perlihatkan 4 pilihan tema tampilan (Standar, Hijau Kontras, Marun & Emas, Mode Gelap).',
      'Klik tombol Simulasi Scan agar hadirin melihat angka Sudah Hadir dan tabel langsung bertambah.',
    ],
    actionHint: 'Buka Kiosk QR lalu tekan Simulasi Scan 1–2 kali.',
  },
  {
    id: 'step-pegawai',
    number: '02',
    title: 'Presensi Langsung dari Aplikasi Pegawai (HP)',
    category: 'Presensi QR',
    duration: '2 menit',
    targetPortal: 'pegawai',
    targetLabel: 'Buka Aplikasi Pegawai',
    script:
      'Setiap guru dan staf TU cukup masuk menggunakan Username dan NIP terdaftar tanpa perlu menghafal kata sandi rumit. Setelah memindai QR di Dewan Guru, sistem langsung menampilkan bukti kehadiran dan menyimpannya ke riwayat pribadi.',
    points: [
      'Guru dapat masuk menggunakan Akun Google sekolah atau mengetik Username dan NIP yang terdaftar.',
      'Tunjukkan bingkai kamera QR asli serta fitur Input Kode sesi aktif jika kamera HP mengalami kendala.',
      'Klik Simulasi Scan Berhasil untuk memperlihatkan tanda bukti Alhamdulillah, Absen Tercatat.',
      'Buka tab Riwayat dan Profil agar guru melihat rekap Hadir, Terlambat, Izin, dan Kartu ID QR pribadi.',
    ],
    actionHint: 'Masuk dengan Akun Google atau NIP lalu coba scan dari HP.',
  },
  {
    id: 'step-kartu',
    number: '03',
    title: 'Pratinjau & Cetak Kartu Identitas QR Pegawai',
    category: 'Cetak Kartu',
    duration: '2 menit',
    targetPortal: 'panduan',
    targetLabel: 'Cetak Semua Kartu',
    script:
      'Selain presensi via HP, Tata Usaha juga dapat mencetak Kartu Identitas & Presensi Pegawai resmi berlogo SDIT Al Izzah Pohuwato. Setiap kartu memuat nama, jabatan, unit kerja, NIY, username login, serta kode QR unik pegawai.',
    points: [
      'Pilih salah satu nama guru atau staf TU di panel kanan untuk memperlihatkan pratinjau kartu satuan.',
      'Klik Cetak Semua Kartu untuk membuka lembar cetak A4 berisi dua kolom kartu siap gunting dan laminating.',
      'Kartu memudahkan guru baru mengingat Username dan NIY saat pertama kali login ke aplikasi.',
    ],
    actionHint: 'Gunakan panel Pratinjau Kartu di sisi kanan halaman ini.',
  },
  {
    id: 'step-rekap',
    number: '04',
    title: 'Monitoring Rekap Otomatis & Unduh Laporan',
    category: 'Rekap Otomatis',
    duration: '2 menit',
    targetPortal: 'admin-rekap',
    targetLabel: 'Buka Dashboard Admin TU',
    script:
      'Seluruh hasil scan dari Dewan Guru langsung terakumulasi otomatis di Dashboard Kepala Sekolah dan Admin TU. Tidak perlu lagi merekap buku absen manual setiap akhir bulan karena laporan siap difilter dan diunduh ke format spreadsheet (CSV/Excel).',
    points: [
      'Soroti 4 ringkasan metrik: Tingkat Kehadiran, Hadir Hari Ini, Keterlambatan, dan Izin/Tugas Dinas.',
      'Demonstrasikan fitur pencarian nama/NIY, filter unit Guru dan Tata Usaha, serta pilihan periode bulan.',
      'Klik Catat Izin / Dinas untuk mencontohkan pencatatan guru yang bertugas luar atau izin sakit.',
      'Klik Unduh Rekap CSV untuk menunjukkan file laporan bulanan yang siap dibuka di Excel.',
    ],
    actionHint: 'Buka Dashboard Admin TU lalu coba filter unit dan catat 1 izin dinas.',
  },
  {
    id: 'step-kelola',
    number: '05',
    title: 'Kelola Data Guru & Pengaturan Hak Akses',
    category: 'Pengaturan Admin',
    duration: '2 menit',
    targetPortal: 'admin-kelola',
    targetLabel: 'Buka Kelola Guru',
    script:
      'Untuk menjaga ketertiban data, hanya Operator Sekolah (Admin Utama) yang berwenang menambah, memperbarui, atau menghapus data guru serta menentukan hak akses Kepala Sekolah, Tata Usaha, dan Guru.',
    points: [
      'Tunjukkan kemudahan menambah data guru baru dan mengedit jabatan atau NIY.',
      'Perlihatkan panel Admin Utama Aplikasi untuk pergantian pejabat operator jika diperlukan.',
      'Jelaskan daftar centang Izin Akses Peran agar pemantauan tetap aman dan sesuai tugas masing-masing.',
    ],
    actionHint: 'Buka Kelola Guru untuk menunjukkan formulir tambah data pegawai.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Mengapa kode QR di layar kiosk berubah setiap 45 detik?',
    a: 'Untuk menjaga integritas kehadiran. Token QR yang berganti secara berkala memastikan pemindaian hanya dapat dilakukan oleh guru atau staf yang benar-benar berada di depan layar kiosk Dewan Guru.',
  },
  {
    q: 'Bagaimana jika kamera HP guru tidak fokus atau ruangan kurang terang?',
    a: 'Aplikasi Pegawai menyediakan tombol lampu kilat serta opsi Input Kode manual. Guru cukup mengetik kode sesi singkat yang tampil tepat di bawah gambar QR pada monitor Dewan Guru.',
  },
  {
    q: 'Bagaimana cara mencatat guru yang sedang tugas luar atau izin sakit?',
    a: 'Admin Tata Usaha membuka menu Dashboard Admin TU, lalu menekan tombol Catat Izin / Dinas. Keterangan akan langsung tampil pada daftar izin dan status kehadiran pegawai tersebut di tabel rekap.',
  },
  {
    q: 'Apakah kartu QR pegawai bisa dicetak sekaligus untuk seluruh guru?',
    a: 'Ya. Melalui tombol Cetak Semua Kartu pada halaman ini, seluruh data guru dan staf TU otomatis disusun dalam tata letak cetak dua kolom siap dicetak pada kertas A4 atau PVC.',
  },
  {
    q: 'Apakah data simulasi ini aman untuk dicoba saat presentasi?',
    a: 'Seluruh data simulasi tersimpan secara lokal di peramban perangkat yang digunakan presentasi, sehingga bebas diuji coba, ditambah izin, maupun dilakukan simulasi scan berulang kali.',
  },
];

interface PanduanPresentasiScreenProps {
  onNavigatePortal: (portal: AppPortal) => void;
}

export function PanduanPresentasiScreen({ onNavigatePortal }: PanduanPresentasiScreenProps) {
  const { staffList, hadirCount, totalSchoolStaff, leaveRecords, primaryAdminName, currentUser } =
    useAttendance();

  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(GUIDE_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [expandedStepId, setExpandedStepId] = useState<string>(GUIDE_STEPS[0].id);
  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    () => staffList.find((s) => s.username === 'siti.rahmawati')?.id ?? staffList[0]?.id ?? ''
  );
  const [bulkPrintMode, setBulkPrintMode] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [csvNotice, setCsvNotice] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(GUIDE_STORAGE_KEY, JSON.stringify(completedIds));
    } catch {
      // ignore storage errors
    }
  }, [completedIds]);

  const toggleCompleted = (id: string) => {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetProgress = () => {
    setCompletedIds([]);
    setExpandedStepId(GUIDE_STEPS[0].id);
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors in restricted iframes
    }
  };

  const handleDownloadCsv = () => {
    downloadRecapCsv(staffList, 'Desember-2026');
    setCsvNotice(true);
    setTimeout(() => setCsvNotice(false), 3000);
  };

  const handlePrint = () => {
    window.print();
  };

  const selectedStaff =
    staffList.find((s) => s.id === selectedStaffId) ?? staffList[0];

  const progressPercent = Math.round((completedIds.length / GUIDE_STEPS.length) * 100);
  const attendancePercent = ((hadirCount / totalSchoolStaff) * 100).toFixed(1);

  if (bulkPrintMode) {
    return (
      <div className="min-h-[calc(100vh-52px)] flex flex-col max-w-[1360px] mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg gap-gutter-lg">
        <header className="no-print bg-light-surface-container-lowest border border-light-outline-variant rounded-xl px-gutter-lg py-gutter-md flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <div className="w-12 h-12 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-xs flex items-center justify-center shrink-0">
              <SchoolLogo />
            </div>
            <div className="flex flex-col">
              <h1 className="font-headline text-headline-md text-light-on-surface">
                Lembar Cetak Kartu QR Pegawai
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Menampilkan {staffList.length} kartu pegawai · Siap cetak ukuran A4 (2 kolom)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => setBulkPrintMode(false)}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-lg whitespace-nowrap shrink-0 hover:bg-light-surface-container transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Kembali ke Panduan</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded-md bg-light-primary text-light-on-primary font-body text-label-lg whitespace-nowrap shrink-0 hover:bg-light-primary-container transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                print
              </span>
              <span>Cetak Semua Kartu</span>
            </button>
          </div>
        </header>

        <section className="print-card-grid grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {staffList.map((member) => (
            <StaffIdCard key={member.id} staff={member} />
          ))}
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-52px)] flex flex-col max-w-[1360px] mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg gap-gutter-lg">
      {/* Header Panduan Presentasi */}
      <header className="no-print bg-light-surface-container-lowest border border-light-outline-variant rounded-xl px-gutter-lg py-gutter-md flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-xs flex items-center justify-center shrink-0">
            <SchoolLogo />
          </div>
          <div className="flex flex-col">
            <h1 className="font-headline text-headline-md text-light-on-surface text-balance">
              Panduan Presentasi untuk Kepala Sekolah
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-balance">
              Alur simulasi terstruktur untuk menjelaskan Presensi QR, cetak kartu pegawai, dan rekap otomatis.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={resetProgress}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-lg whitespace-nowrap shrink-0 hover:bg-light-surface-container transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              restart_alt
            </span>
            <span>Reset Progres</span>
          </button>

          <button
            type="button"
            onClick={() => setBulkPrintMode(true)}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded-md bg-light-primary text-light-on-primary font-body text-label-lg whitespace-nowrap shrink-0 hover:bg-light-primary-container transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              badge
            </span>
            <span>Lihat Semua Kartu</span>
          </button>
        </div>
      </header>

      {/* Ringkasan Progres Simulasi */}
      <section className="no-print bg-light-surface-container-lowest border border-light-outline-variant rounded-xl px-gutter-lg py-gutter-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs flex-1">
          <div className="flex flex-wrap items-center gap-gutter-sm text-label-sm text-light-on-surface-variant">
            <span className="font-body font-semibold text-light-on-surface tabular-nums">
              {completedIds.length} / {GUIDE_STEPS.length} langkah selesai
            </span>
            <span aria-hidden="true">·</span>
            <span>Estimasi ±10 menit</span>
            <span aria-hidden="true">·</span>
            <span>Penanggung jawab demo: {primaryAdminName}</span>
          </div>
          <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
            <motion.div
              initial={false}
              animate={{ scaleX: Math.max(0, Math.min(1, progressPercent / 100)) }}
              transition={{ duration: 0.35, ease: SMOOTH_EASE }}
              style={{ transformOrigin: '0% 50%' }}
              className="w-full h-full bg-light-primary rounded-full"
            />
          </div>
        </div>

        <div className="flex items-center gap-gutter-md shrink-0 font-mono text-mono-sm text-light-primary tabular-nums">
          <span>{progressPercent}% Selesai</span>
        </div>
      </section>

      {/* Konten Utama: 7/12 Agenda & Naskah Presentasi + 5/12 Pratinjau Cetak Kartu & Rekap */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Kolom Kiri: 5 Langkah Panduan Simulasi */}
        <section className="no-print lg:col-span-7 flex flex-col gap-gutter-md">
          <div className="flex items-baseline justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Urutan Skenario Simulasi
            </h2>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Klik langkah untuk membuka naskah bicara
            </span>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {GUIDE_STEPS.map((step) => {
              const isExpanded = expandedStepId === step.id;
              const isDone = completedIds.includes(step.id);

              return (
                <article
                  key={step.id}
                  className={`rounded-xl border transition-colors duration-state-change ${
                    isExpanded
                      ? 'bg-light-surface-container-lowest border-light-primary'
                      : 'bg-light-surface-container-lowest border-light-outline-variant'
                  }`}
                >
                  <div className="p-gutter-md flex items-center justify-between gap-gutter-sm">
                    <div className="flex items-start gap-gutter-sm min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleCompleted(step.id)}
                        aria-label={
                          isDone
                            ? `Tandai langkah ${step.number} belum selesai`
                            : `Tandai langkah ${step.number} selesai`
                        }
                        className={`mt-0.5 inline-flex items-center justify-center w-6 h-6 rounded-md border shrink-0 transition-colors duration-state-change ${
                          isDone
                            ? 'bg-light-primary border-light-primary text-light-on-primary'
                            : 'bg-light-surface-container-low border-light-outline-variant text-transparent hover:border-light-primary'
                        }`}
                      >
                        <span className="material-symbols-outlined text-title-md">check</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedStepId(isExpanded ? '' : step.id)
                        }
                        aria-expanded={isExpanded}
                        className="flex flex-col text-left min-w-0 flex-1 gap-gutter-xs"
                      >
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          Langkah {step.number} · {step.category} · {step.duration}
                          {isDone ? ' · Sudah dipraktikkan' : ''}
                        </span>
                        <span
                          className={`font-headline text-title-md ${
                            isDone ? 'text-light-on-surface-variant line-through' : 'text-light-on-surface'
                          }`}
                        >
                          {step.title}
                        </span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedStepId(isExpanded ? '' : step.id)}
                      aria-label={isExpanded ? 'Tutup rincian langkah' : 'Buka rincian langkah'}
                      className="inline-flex items-center justify-center w-10 h-10 rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low shrink-0"
                    >
                      <motion.span
                        animate={{ rotate: isExpanded ? 180 : 0 }}
                        transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                        className="material-symbols-outlined text-headline-sm"
                      >
                        expand_more
                      </motion.span>
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        key={`step-body-${step.id}`}
                        variants={panelCollapseVariants}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        className="overflow-hidden"
                      >
                        <div className="px-gutter-md pb-gutter-md pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-md">
                      {/* Naskah Bicara */}
                      <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
                        <span className="font-body text-label-sm font-semibold text-light-primary">
                          Naskah Bicara Singkat
                        </span>
                        <p className="font-body text-body-md text-light-on-surface leading-relaxed">
                          &ldquo;{step.script}&rdquo;
                        </p>
                      </div>

                      {/* Poin yang Ditunjukkan */}
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-body text-label-sm font-semibold text-light-on-surface">
                          Poin yang Ditunjukkan ke Hadirin
                        </span>
                        <ul className="flex flex-col gap-gutter-xs font-body text-body-md text-light-on-surface-variant list-disc pl-5">
                          {step.points.map((point, idx) => (
                            <li key={idx}>{point}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Footer Aksi */}
                      <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          Saran praktik: {step.actionHint}
                        </span>

                        <div className="flex items-center gap-gutter-xs shrink-0">
                          {(step.id === 'step-kartu' ||
                            currentUser?.access === 'Admin Utama' ||
                            step.targetPortal === 'pegawai' ||
                            step.targetPortal === 'admin-rekap') && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!isDone) toggleCompleted(step.id);
                                if (step.id === 'step-kartu') {
                                  setBulkPrintMode(true);
                                } else {
                                  onNavigatePortal(step.targetPortal);
                                }
                              }}
                              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-[40px] rounded-md bg-light-primary text-light-on-primary font-body text-label-sm whitespace-nowrap shrink-0 hover:bg-light-primary-container transition-colors duration-state-change"
                            >
                              <span>{step.targetLabel}</span>
                              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                                arrow_forward
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </article>
              );
            })}
          </div>
        </section>

        {/* Kolom Kanan: Cetak Kartu Satuan + Rekap Otomatis Live + Akun Demo */}
        <aside className="lg:col-span-5 flex flex-col gap-gutter-lg">
          {/* Pratinjau & Cetak Kartu Pegawai */}
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
            <div className="no-print flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Pratinjau &amp; Cetak Kartu Pegawai
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Pilih pegawai untuk melihat contoh kartu identitas dan kode QR unik siap cetak.
              </p>
            </div>

            <div className="no-print flex flex-col gap-gutter-xs">
              <label
                htmlFor="select-card-staff"
                className="font-body text-label-sm text-light-on-surface-variant"
              >
                Pilih Guru atau Staf TU
              </label>
              <select
                id="select-card-staff"
                value={selectedStaffId}
                onChange={(e) => setSelectedStaffId(e.target.value)}
                className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                {staffList.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} — {member.unit}
                  </option>
                ))}
              </select>
            </div>

            {selectedStaff && (
              <div className="print-card-grid">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={selectedStaff.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                  >
                    <StaffIdCard staff={selectedStaff} compact />
                  </motion.div>
                </AnimatePresence>
              </div>
            )}

            <div className="no-print flex flex-col sm:flex-row gap-gutter-sm">
              <button
                type="button"
                onClick={handlePrint}
                className="flex-1 inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-md bg-light-primary text-light-on-primary font-body text-label-lg whitespace-nowrap shrink-0 hover:bg-light-primary-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  print
                </span>
                <span>Cetak Kartu Ini</span>
              </button>

              <button
                type="button"
                onClick={() => setBulkPrintMode(true)}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-lg whitespace-nowrap shrink-0 hover:bg-light-surface-container transition-colors duration-state-change"
              >
                <span>Semua ({staffList.length})</span>
              </button>
            </div>
          </article>

          {/* Ringkasan Rekap Otomatis Live */}
          <article className="no-print bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Demo Rekap Otomatis
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Angka di bawah tersinkronisasi langsung dengan setiap simulasi scan di Kiosk maupun HP.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-gutter-sm text-center">
              <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
                <span className="font-headline text-headline-sm text-light-primary tabular-nums">
                  {hadirCount}/{totalSchoolStaff}
                </span>
                <span className="font-body text-label-sm text-light-on-surface-variant">Hadir</span>
              </div>
              <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
                <span className="font-headline text-headline-sm text-success tabular-nums">
                  {attendancePercent}%
                </span>
                <span className="font-body text-label-sm text-light-on-surface-variant">Persentase</span>
              </div>
              <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
                <span className="font-headline text-headline-sm text-light-on-surface tabular-nums">
                  {leaveRecords.length}
                </span>
                <span className="font-body text-label-sm text-light-on-surface-variant">Izin/Dinas</span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-lg whitespace-nowrap shrink-0 hover:bg-light-surface-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  download
                </span>
                <span>Unduh Rekap CSV (Excel)</span>
              </button>
              {csvNotice && (
                <p className="font-body text-label-sm text-success text-center">
                  File rekap presensi CSV berhasil diunduh.
                </p>
              )}
            </div>
          </article>

          {/* Akun Demo Cepat */}
          <article className="no-print bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Akun Uji Coba Login Pegawai
            </h2>

            <div className="flex flex-col divide-y divide-light-outline-variant">
              {[
                {
                  key: 'guru',
                  label: 'Guru Kelas IV A — Ustadzah Siti Rahmawati',
                  username: 'siti.rahmawati',
                  nip: '19890412 201503 2 001',
                },
                {
                  key: 'kepsek',
                  label: 'Kepala Sekolah — Ustadz Ahmad Fauzi',
                  username: 'ahmad.fauzi',
                  nip: '19840210 201201 1 001',
                },
              ].map((acc) => (
                <div key={acc.key} className="py-gutter-sm first:pt-0 last:pb-0 flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-lg text-light-on-surface">
                    {acc.label}
                  </span>
                  <div className="flex items-center justify-between gap-gutter-sm font-mono text-mono-sm text-light-on-surface-variant">
                    <span className="tabular-nums truncate">
                      {acc.username} · {acc.nip}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(`${acc.username} | ${acc.nip}`, acc.key)
                      }
                      className="font-body text-label-sm text-light-primary hover:underline whitespace-nowrap shrink-0"
                    >
                      {copiedKey === acc.key ? 'Tersalin' : 'Salin'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </aside>
      </main>

      {/* Tanya Jawab Umum (FAQ Presentasi) */}
      <section className="no-print bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-sm text-light-on-surface">
            Pertanyaan Umum Saat Sosialisasi
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Jawaban ringkas untuk pertanyaan yang sering diajukan Kepala Sekolah, Guru, dan Staf TU.
          </p>
        </div>

        <div className="divide-y divide-light-outline-variant">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={idx} className="py-gutter-sm first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-gutter-md text-left py-gutter-xs min-h-[44px]"
                >
                  <span className="font-body text-title-md text-light-on-surface">{item.q}</span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                    className="material-symbols-outlined text-title-md text-light-on-surface-variant shrink-0"
                    aria-hidden="true"
                  >
                    expand_more
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key={`faq-answer-${idx}`}
                      variants={panelCollapseVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="overflow-hidden"
                    >
                      <p className="pt-gutter-xs pb-gutter-xs font-body text-body-md text-light-on-surface-variant max-w-3xl leading-relaxed">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
