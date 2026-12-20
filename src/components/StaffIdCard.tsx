import { QRCodeSVG } from 'qrcode.react';
import { getInitials } from '../context/AttendanceContext';
import { ScheduleConfig, StaffMember } from '../types';
import { SchoolLogo } from './SchoolLogo';

export type CardOrientation = 'landscape' | 'portrait';

export function buildStaffQrPayload(staff: StaffMember): string {
  const cleanNip = (staff.niy || staff.id).replace(/\s+/g, '');
  return `ALIZZAH-ID:${staff.username}:${cleanNip}`;
}

interface StaffIdCardProps {
  staff: StaffMember;
  orientation?: CardOrientation;
  side?: 'front' | 'back';
  showCutGuide?: boolean;
  compact?: boolean;
  scheduleConfig?: ScheduleConfig;
  className?: string;
}

export function StaffIdCard({
  staff,
  orientation = 'landscape',
  side = 'front',
  showCutGuide,
  compact = false,
  scheduleConfig,
  className = '',
}: StaffIdCardProps) {
  const qrValue = buildStaffQrPayload(staff);
  const initials = getInitials(staff.name);
  const renderCutGuide = showCutGuide ?? !compact;
  const cutClass = renderCutGuide
    ? 'border border-dashed border-light-outline p-[2mm] rounded-md bg-light-surface-bright'
    : '';
  const unitAccent =
    staff.unit === 'Tata Usaha'
      ? 'bg-gold-accent text-on-gold-accent'
      : 'bg-light-primary text-light-on-primary';

  if (orientation === 'portrait') {
    if (side === 'back') {
      return (
        <div className={`print-id-card inline-block ${cutClass} ${className}`}>
          <div className="w-[54mm] h-[85.6mm] rounded-md border border-light-outline-variant bg-light-surface-bright overflow-hidden flex flex-col justify-between text-light-on-surface">
            <div className="bg-light-primary text-light-on-primary px-3 py-2.5 flex items-center gap-2 border-b-2 border-gold-accent">
              <div className="w-6 h-6 rounded bg-light-surface-bright p-0.5 shrink-0 flex items-center justify-center">
                <SchoolLogo alt="" />
              </div>
              <div className="min-w-0 leading-tight">
                <p className="font-headline text-[8px] font-bold tracking-wide uppercase truncate">
                  SDIT Al Izzah
                </p>
                <p className="font-body text-[7px] text-light-on-primary-container truncate">
                  Tata Tertib Presensi
                </p>
              </div>
            </div>

            <div className="px-3 py-2 flex flex-col gap-1.5 text-[7px] leading-snug text-light-on-surface-variant flex-1">
              <p className="font-semibold text-light-on-surface text-[7.5px]">Ketentuan Kartu:</p>
              <ol className="list-decimal pl-3 flex flex-col gap-1">
                <li>Kartu ini wajib dibawa selama jam dinas sekolah.</li>
                <li>Presensi dilakukan di Kiosk QR Dewan Guru.</li>
                <li>Dilarang memindahtangankan atau menitipkan presensi.</li>
                <li>Jika kartu hilang, segera lapor ke Operator TU.</li>
              </ol>

              {scheduleConfig && (
                <div className="mt-auto pt-2 border-t border-light-outline-variant flex flex-col gap-0.5 text-[6.5px] font-mono text-light-on-surface">
                  <span>Masuk: {scheduleConfig.jamMasukStart}–{scheduleConfig.batasTelat} WITA</span>
                  <span>
                    Pulang:{' '}
                    {staff.unit === 'Tata Usaha'
                      ? scheduleConfig.jamPulangEnd
                      : scheduleConfig.jamPulangStart}{' '}
                    WITA
                  </span>
                </div>
              )}
            </div>

            <div className="bg-light-surface-container-low px-3 py-2 border-t border-light-outline-variant text-center">
              <p className="font-body text-[6.5px] text-light-on-surface-variant">
                Kab. Pohuwato, Gorontalo
              </p>
              <p className="font-headline text-[7px] font-semibold text-light-primary">
                Berakhlak • Cerdas • Disiplin
              </p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={`print-id-card inline-block ${cutClass} ${className}`}>
        <div className="w-[54mm] h-[85.6mm] rounded-md border border-light-outline-variant bg-light-surface-bright overflow-hidden flex flex-col justify-between text-light-on-surface">
          {/* Header Hijau Sekolah */}
          <div className="bg-light-primary text-light-on-primary px-3 py-2.5 flex flex-col items-center text-center gap-1 border-b-2 border-gold-accent">
            <div className="w-8 h-8 rounded bg-light-surface-bright p-0.5 flex items-center justify-center shadow-xs">
              <SchoolLogo alt="" />
            </div>
            <div className="leading-tight">
              <p className="font-headline text-[8.5px] font-bold tracking-wide uppercase">
                SDIT Al Izzah
              </p>
              <p className="font-body text-[6.5px] text-light-on-primary-container tracking-wider uppercase">
                Pohuwato • Gorontalo
              </p>
            </div>
          </div>

          {/* Identitas Pegawai */}
          <div className="px-2.5 pt-2 flex flex-col items-center text-center gap-1">
            <div className="w-9 h-9 rounded-full bg-light-surface-container-low border border-light-primary text-light-primary flex items-center justify-center">
              <span className="font-headline text-[11px] font-bold">{initials}</span>
            </div>
            <p className="font-headline text-[8.5px] font-bold text-light-on-surface leading-tight line-clamp-2 min-h-[20px]">
              {staff.name}
            </p>
            <p className="font-body text-[6.5px] text-light-on-surface-variant leading-tight line-clamp-1">
              {staff.role}
            </p>
            <span className={`px-2 py-0.5 rounded-full font-body text-[6px] font-semibold uppercase tracking-wider ${unitAccent}`}>
              {staff.unit}
            </span>
          </div>

          {/* QR Code Asli */}
          <div className="px-3 pb-2 flex flex-col items-center gap-1">
            <div className="p-1.5 rounded bg-light-surface-bright border border-light-outline-variant">
              <QRCodeSVG value={qrValue} size={74} level="M" bgColor="#FFFFFF" fgColor="#1A1C16" />
            </div>
            <p className="font-mono text-[6px] text-light-on-surface-variant tabular-nums tracking-tight truncate max-w-full">
              {staff.niy}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Landscape CR80 (85.6mm x 54mm)
  if (side === 'back') {
    return (
      <div className={`print-id-card inline-block ${cutClass} ${className}`}>
        <div className="w-[85.6mm] h-[54mm] rounded-md border border-light-outline-variant bg-light-surface-bright overflow-hidden flex flex-col justify-between text-light-on-surface">
          <div className="bg-light-primary text-light-on-primary px-3.5 py-2 flex items-center justify-between border-b-2 border-gold-accent">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-light-surface-bright p-0.5 flex items-center justify-center shrink-0">
                <SchoolLogo alt="" />
              </div>
              <div className="leading-tight">
                <p className="font-headline text-[8.5px] font-bold uppercase tracking-wide">
                  SDIT Al Izzah Pohuwato
                </p>
                <p className="font-body text-[6.5px] text-light-on-primary-container">
                  Kartu Presensi Resmi Guru &amp; Staf TU
                </p>
              </div>
            </div>
            <span className="font-mono text-[6px] text-light-on-primary-container uppercase">
              ID • {staff.unit === 'Tata Usaha' ? 'TU' : 'GR'}
            </span>
          </div>

          <div className="px-3.5 py-2 grid grid-cols-12 gap-2 items-center flex-1 text-[6.8px] leading-snug text-light-on-surface-variant">
            <div className="col-span-8 flex flex-col gap-1">
              <p className="font-semibold text-light-on-surface text-[7.5px]">Tata Tertib Presensi:</p>
              <ol className="list-decimal pl-3 flex flex-col gap-0.5">
                <li>Wajib dibawa saat bertugas di lingkungan sekolah.</li>
                <li>Scan QR di Kiosk Dewan Guru sesuai jam operasional.</li>
                <li>Dilarang menitipkan atau menyalahgunakan kartu.</li>
                <li>Kehilangan kartu segera dilaporkan ke Operator TU.</li>
              </ol>
            </div>
            <div className="col-span-4 border-l border-light-outline-variant pl-2.5 flex flex-col gap-1 font-mono text-[6.5px] text-light-on-surface">
              <span className="font-body font-semibold text-[6.5px] text-light-primary uppercase">
                Jam Kerja
              </span>
              <span>Masuk: {scheduleConfig?.jamMasukStart ?? '06:30'}</span>
              <span>Batas: {scheduleConfig?.batasTelat ?? '07:15'}</span>
              <span>
                Pulang:{' '}
                {staff.unit === 'Tata Usaha'
                  ? scheduleConfig?.jamPulangEnd ?? '16:00'
                  : scheduleConfig?.jamPulangStart ?? '14:30'}
              </span>
              <span className="text-[6px] text-light-on-surface-variant">WITA</span>
            </div>
          </div>

          <div className="bg-light-surface-container-low px-3.5 py-1.5 border-t border-light-outline-variant flex items-center justify-between text-[6.5px] text-light-on-surface-variant">
            <span>Lokasi Kiosk: Dewan Guru</span>
            <span className="font-headline font-semibold text-light-primary">
              Berakhlak • Cerdas • Disiplin
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`print-id-card inline-block ${cutClass} ${className}`}>
      <div className="w-[85.6mm] h-[54mm] rounded-md border border-light-outline-variant bg-light-surface-bright overflow-hidden flex flex-col justify-between text-light-on-surface">
        {/* Header Bar */}
        <div className="bg-light-primary text-light-on-primary px-3.5 py-2 flex items-center justify-between border-b-2 border-gold-accent">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded bg-light-surface-bright p-0.5 flex items-center justify-center shrink-0">
              <SchoolLogo alt="" />
            </div>
            <div className="leading-tight min-w-0">
              <p className="font-headline text-[9px] font-bold uppercase tracking-wide truncate">
                SDIT Al Izzah Pohuwato
              </p>
              <p className="font-body text-[6.5px] text-light-on-primary-container truncate">
                Kartu Identitas &amp; Presensi QR Pegawai
              </p>
            </div>
          </div>
          <span className="px-1.5 py-0.5 rounded bg-light-surface-bright/15 font-body text-[6px] font-semibold uppercase tracking-wider shrink-0">
            {staff.unit}
          </span>
        </div>

        {/* Body */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2.5 flex-1">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-full bg-light-surface-container-low border border-light-primary text-light-primary flex items-center justify-center shrink-0">
              <span className="font-headline text-[12px] font-bold">{initials}</span>
            </div>
            <div className="flex flex-col gap-0.5 min-w-0 flex-1">
              <p className="font-headline text-[9.5px] font-bold text-light-on-surface leading-tight line-clamp-2">
                {staff.name}
              </p>
              <p className="font-body text-[7px] text-light-on-surface-variant line-clamp-1">
                {staff.role}
              </p>
              <div className="mt-1.5 pt-1 border-t border-light-outline-variant flex flex-col gap-0.5">
                <span className="font-body text-[5.5px] uppercase tracking-wider text-light-on-surface-variant">
                  NIY / NIP
                </span>
                <span className="font-mono text-[7px] font-medium text-light-on-surface tabular-nums truncate">
                  {staff.niy}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-0.5 shrink-0">
            <div className="p-1.5 rounded bg-light-surface-bright border border-light-outline-variant">
              <QRCodeSVG value={qrValue} size={68} level="M" bgColor="#FFFFFF" fgColor="#1A1C16" />
            </div>
            <span className="font-mono text-[5.5px] text-light-on-surface-variant tracking-tight">
              @{staff.username}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-light-surface-container-low px-3.5 py-1 border-t border-light-outline-variant flex items-center justify-between text-[6px] text-light-on-surface-variant">
          <span>Kab. Pohuwato, Gorontalo</span>
          <span className="font-body font-semibold text-light-primary">
            Presensi QR • Dewan Guru
          </span>
        </div>
      </div>
    </div>
  );
}
