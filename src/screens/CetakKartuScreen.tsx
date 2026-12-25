import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { SMOOTH_SPRING } from '../components/motion';
import { SchoolLogo } from '../components/SchoolLogo';
import { ScrollReveal } from '../components/ScrollReveal';
import { CardOrientation, StaffIdCard } from '../components/StaffIdCard';
import { useAttendance } from '../context/AttendanceContext';
import { UnitKerja } from '../types';

interface CetakKartuScreenProps {
  onBack: () => void;
}

export function CetakKartuScreen({ onBack }: CetakKartuScreenProps) {
  const { staffList, scheduleConfig } = useAttendance();

  const [searchQuery, setSearchQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState<'semua' | UnitKerja>('semua');
  const [orientation, setOrientation] = useState<CardOrientation>('landscape');
  const [includeBack, setIncludeBack] = useState(false);
  const [showCutGuide, setShowCutGuide] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(staffList.map((s) => s.id))
  );

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return staffList.filter((item) => {
      const matchUnit = unitFilter === 'semua' || item.unit === unitFilter;
      const matchQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.niy.toLowerCase().includes(q) ||
        item.role.toLowerCase().includes(q);
      return matchUnit && matchQ;
    });
  }, [staffList, searchQuery, unitFilter]);

  const cardsToPrint = useMemo(
    () => filteredStaff.filter((s) => selectedIds.has(s.id)),
    [filteredStaff, selectedIds]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      filteredStaff.forEach((s) => next.add(s.id));
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const handlePrint = () => {
    if (cardsToPrint.length === 0) return;
    window.print();
  };

  return (
    <div className="print-sheet min-h-[calc(100vh-52px)] flex flex-col max-w-[1360px] mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg gap-gutter-lg">
      {/* Header (Non-print) */}
      <header className="no-print bg-light-surface-container-lowest border border-light-outline-variant rounded-xl px-gutter-lg py-gutter-md flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-xs flex items-center justify-center shrink-0">
            <SchoolLogo />
          </div>
          <div className="flex flex-col">
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Cetak Kartu ID QR Guru &amp; TU
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-balance">
              Lembar cetak ukuran A4 siap potong (standar CR80) dengan kode QR asli yang dapat dipindai.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span>Kembali</span>
          </button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={cardsToPrint.length === 0}
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded-md bg-light-primary text-light-on-primary font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change hover:bg-light-primary-container disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              print
            </span>
            <span>Cetak / Simpan PDF ({cardsToPrint.length})</span>
          </motion.button>
        </div>
      </header>

      {/* Panel Pengaturan Cetak & Pemilihan Pegawai (Non-print) */}
      <ScrollReveal>
        <section className="no-print bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md">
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
                        layoutId="cetak-unit-pill"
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

          {/* Format Kartu */}
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div
              className="inline-flex p-gutter-xs rounded-lg bg-light-surface-container border border-light-outline-variant"
              role="group"
              aria-label="Orientasi kartu"
            >
              {(
                [
                  { id: 'landscape', label: 'Mendatar (ID Card)' },
                  { id: 'portrait', label: 'Tegak (Lanyard)' },
                ] as const
              ).map((opt) => {
                const active = orientation === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOrientation(opt.id)}
                    className={`relative px-gutter-sm py-gutter-xs rounded-md font-body text-label-sm whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                      active
                        ? 'text-light-on-surface'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="cetak-orientation-pill"
                        transition={SMOOTH_SPRING}
                        className="absolute inset-0 rounded-md bg-light-surface-container-lowest border border-light-outline-variant z-0"
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <label className="inline-flex items-center gap-gutter-xs font-body text-label-sm text-light-on-surface cursor-pointer select-none px-gutter-xs">
              <input
                type="checkbox"
                checked={includeBack}
                onChange={(e) => setIncludeBack(e.target.checked)}
                className="w-4 h-4 rounded accent-light-primary"
              />
              <span>Sertakan sisi belakang</span>
            </label>

            <label className="inline-flex items-center gap-gutter-xs font-body text-label-sm text-light-on-surface cursor-pointer select-none px-gutter-xs">
              <input
                type="checkbox"
                checked={showCutGuide}
                onChange={(e) => setShowCutGuide(e.target.checked)}
                className="w-4 h-4 rounded accent-light-primary"
              />
              <span>Garis potong</span>
            </label>
          </div>
        </div>

        {/* Pilihan Massal Pegawai */}
        <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Pilih pegawai yang akan dicetak ({cardsToPrint.length} dari {filteredStaff.length} dipilih):
            </span>
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                onClick={selectAllVisible}
                className="px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container border border-light-outline-variant font-body text-label-sm text-light-on-surface hover:bg-light-surface-container-high transition-colors duration-state-change"
              >
                Pilih Semua
              </button>
              <button
                type="button"
                onClick={clearSelection}
                className="px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-label-sm text-light-on-surface-variant hover:bg-light-surface-container transition-colors duration-state-change"
              >
                Kosongkan
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-gutter-xs">
            {filteredStaff.map((staff) => {
              const checked = selectedIds.has(staff.id);
              return (
                <label
                  key={staff.id}
                  className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-md border font-body text-label-sm cursor-pointer transition-colors duration-state-change ${
                    checked
                      ? 'bg-success-container text-on-success-container border-light-primary/40'
                      : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSelect(staff.id)}
                    className="w-3.5 h-3.5 rounded accent-light-primary"
                  />
                  <span>{staff.name}</span>
                </label>
              );
            })}
          </div>
        </div>
        </section>
      </ScrollReveal>

      {/* Judul Kecil Saat Dicetak */}
      <div className="print-only mb-4 pb-2 border-b border-light-outline-variant flex items-center justify-between text-light-on-surface">
        <span className="font-headline text-label-lg">
          Lembar Cetak Kartu ID QR — SDIT Al Izzah Pohuwato
        </span>
        <span className="font-body text-label-sm text-light-on-surface-variant">
          {cardsToPrint.length} Kartu • Standar CR80 ({orientation === 'landscape' ? '85,6 × 54 mm' : '54 × 85,6 mm'})
        </span>
      </div>

      {/* Area Pratinjau & Cetak Lembar Kartu */}
      <main className="flex-1">
        {cardsToPrint.length === 0 ? (
          <div className="no-print bg-light-surface-container-lowest rounded-xl border border-light-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-headline-lg text-light-on-surface-variant">
              badge
            </span>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Pilih minimal satu guru atau staf TU di atas untuk menampilkan pratinjau kartu cetak.
            </p>
          </div>
        ) : (
          <div
            className={
              orientation === 'portrait'
                ? 'print-card-grid-portrait flex flex-wrap justify-center gap-gutter-md'
                : 'print-card-grid flex flex-wrap justify-center gap-gutter-md'
            }
          >
            {cardsToPrint.map((staff) => (
              <StaffIdCard
                key={`${staff.id}-front`}
                staff={staff}
                orientation={orientation}
                side="front"
                showCutGuide={showCutGuide}
                scheduleConfig={scheduleConfig}
              />
            ))}
          </div>
        )}

        {/* Sisi Belakang (Opsional) */}
        {includeBack && cardsToPrint.length > 0 && (
          <section className="mt-gutter-xl pt-gutter-lg border-t border-light-outline-variant break-before-page">
            <h2 className="no-print font-headline text-headline-sm text-light-on-surface mb-gutter-md text-center">
              Sisi Belakang Kartu (Tata Tertib &amp; Jam Kerja)
            </h2>
            <div className="print-only mb-4 pb-2 border-b border-light-outline-variant flex items-center justify-between text-light-on-surface">
              <span className="font-headline text-label-lg">
                Sisi Belakang Kartu ID QR — SDIT Al Izzah Pohuwato
              </span>
              <span className="font-body text-label-sm text-light-on-surface-variant">
                {cardsToPrint.length} Kartu
              </span>
            </div>
            <div
              className={
                orientation === 'portrait'
                  ? 'print-card-grid-portrait flex flex-wrap justify-center gap-gutter-md'
                  : 'print-card-grid flex flex-wrap justify-center gap-gutter-md'
              }
            >
              {cardsToPrint.map((staff) => (
                <StaffIdCard
                  key={`${staff.id}-back`}
                  staff={staff}
                  orientation={orientation}
                  side="back"
                  showCutGuide={showCutGuide}
                  scheduleConfig={scheduleConfig}
                />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
