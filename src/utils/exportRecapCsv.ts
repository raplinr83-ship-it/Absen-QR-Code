import { StaffMember } from '../types';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadRecapCsv(staffList: StaffMember[], periodLabel = 'Desember-2026'): void {
  const headers = [
    'No',
    'Nama Lengkap',
    'NIY / NIP',
    'Jabatan',
    'Unit Kerja',
    'Peran Akses',
    'Hadir (19 Hari)',
    'Terlambat',
    'Izin / Dinas',
    'Scan Terakhir',
    'Status Hari Ini',
  ];

  const rows = staffList.map((item, idx) => [
    idx + 1,
    item.name,
    item.niy,
    item.role,
    item.unit,
    item.access,
    `${item.hadirCount}/19`,
    item.telatCount,
    item.izinCount,
    item.lastScan,
    item.todayStatus,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `Rekap-Presensi-SDIT-Al-Izzah-${periodLabel}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
