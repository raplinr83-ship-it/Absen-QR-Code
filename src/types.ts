export type UnitKerja = 'Guru' | 'Tata Usaha' | 'Yayasan';

export type AccessRole = 'Pengguna' | 'Pemantau' | 'Direktur Pendidikan' | 'Admin Utama';

export type ProfileStatus = 'incomplete' | 'pending' | 'approved' | 'rejected';

export type AttendanceStatus = 'Tepat Waktu' | 'Terlambat' | 'Tugas Dinas' | 'Izin Sakit' | 'Izin Pribadi' | 'Belum Absen';

export type KioskSession = 'masuk' | 'pulang';

export type KioskTheme = 'standar' | 'hijau-kontras' | 'marun-emas' | 'mode-gelap';

export type AppPortal = 'kiosk' | 'pegawai' | 'admin-rekap' | 'admin-kelola' | 'cetak-kartu' | 'panduan';

export type PegawaiScreen = 'login' | 'scanner' | 'scan-berhasil' | 'riwayat' | 'profil';

export interface StaffMember {
  id: string;
  name: string;
  username: string;
  niy: string;
  role: string;
  unit: UnitKerja;
  access: AccessRole;
  phone: string;
  jamMasuk: string;
  jamPulang: string;
  hadirCount: number;
  telatCount: number;
  izinCount: number;
  lastScan: string;
  todayStatus: AttendanceStatus;
}

export interface KioskLogItem {
  id: string;
  staffId?: string;
  name: string;
  role: string;
  unit: UnitKerja;
  time: string;
  dateLabel?: string;
  status: 'Tepat Waktu' | 'Terlambat';
  session: KioskSession;
}

export interface HistoryItem {
  id: string;
  date: string;
  masuk: string;
  pulang: string;
  lokasi: string;
  status: 'Tepat Waktu' | 'Terlambat';
}

export type LeaveStatus = 'Menunggu' | 'Disetujui' | 'Ditolak';

export interface LeaveRecord {
  id: string;
  name: string;
  type: 'Tugas Dinas' | 'Izin Sakit' | 'Izin Pribadi';
  note: string;
  dateLabel?: string;
  status?: LeaveStatus;
  unit?: UnitKerja;
}

export interface ScheduleConfig {
  jamMasukStart: string;
  batasTelat: string;
  jamPulangStart: string;
  jamPulangEnd: string;
  soundEnabled: boolean;
}

export interface RolePermissions {
  operator: boolean;
  kepalaSekolah: boolean;
  tataUsaha: boolean;
  guru: boolean;
}

export interface ScanConfirmation {
  staffName: string;
  staffInitials: string;
  staffRole: string;
  staffUnit: UnitKerja;
  status: 'Tepat Waktu' | 'Terlambat';
  scanTime: string;
  dateLabel: string;
  sessionLabel: string;
  lokasi: string;
  sessionCode: string;
}
