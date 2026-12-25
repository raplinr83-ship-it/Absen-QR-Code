import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  AccessRole,
  HistoryItem,
  KioskLogItem,
  KioskSession,
  KioskTheme,
  LeaveRecord,
  LeaveStatus,
  ProfileStatus,
  RolePermissions,
  ScanConfirmation,
  ScheduleConfig,
  StaffMember,
  UnitKerja,
} from '../types';
import { playScanChime } from '../utils/audioChime';

const STORAGE_KEY = 'alizzah_presensi_state_v1';
const CHANNEL_NAME = 'alizzah_presensi_sync_v1';

export function getInitials(name: string): string {
  const cleaned = name
    .replace(/^(Ustadzah|Ustadz|Moh\.|Hj\.|H\.)\s+/i, '')
    .replace(/,.*$/, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AZ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const INITIAL_STAFF: StaffMember[] = [
  {
    id: 'staff-1',
    name: 'Zulkifli Huntua',
    username: 'zulkifli.huntua',
    niy: '19950114 202102 1 007',
    role: 'Operator Sekolah (Dapodik)',
    unit: 'Tata Usaha',
    access: 'Admin Utama',
    phone: '0852-4012-7740',
    jamMasuk: '07:15 WITA',
    jamPulang: '15:00 WITA',
    hadirCount: 17,
    telatCount: 2,
    izinCount: 0,
    lastScan: '07:16 WITA',
    todayStatus: 'Terlambat',
  },
  {
    id: 'staff-2',
    name: 'Ustadz Ahmad Fauzi, S.Pd.I',
    username: 'ahmad.fauzi',
    niy: '19840210 201201 1 001',
    role: 'Kepala Sekolah',
    unit: 'Guru',
    access: 'Pemantau',
    phone: '0812-4309-8811',
    jamMasuk: '07:15 WITA',
    jamPulang: '14:30 WITA',
    hadirCount: 19,
    telatCount: 0,
    izinCount: 0,
    lastScan: '06:51 WITA',
    todayStatus: 'Tepat Waktu',
  },
  {
    id: 'staff-3',
    name: 'Ustadzah Siti Rahmawati, S.Pd',
    username: 'siti.rahmawati',
    niy: '19890412 201503 2 001',
    role: 'Guru Kelas IV A',
    unit: 'Guru',
    access: 'Pengguna',
    phone: '0852-4018-9921',
    jamMasuk: '07:15 WITA',
    jamPulang: '14:30 WITA',
    hadirCount: 18,
    telatCount: 1,
    izinCount: 0,
    lastScan: '07:11 WITA',
    todayStatus: 'Tepat Waktu',
  },
  {
    id: 'staff-4',
    name: 'Moh. Ridwan Hulopi, S.Kom',
    username: 'ridwan.hulopi',
    niy: '19930819 201907 1 004',
    role: 'Staf Administrasi & IT',
    unit: 'Tata Usaha',
    access: 'Pengguna',
    phone: '0821-9045-3312',
    jamMasuk: '07:15 WITA',
    jamPulang: '15:00 WITA',
    hadirCount: 19,
    telatCount: 0,
    izinCount: 0,
    lastScan: '07:09 WITA',
    todayStatus: 'Tepat Waktu',
  },
  {
    id: 'staff-5',
    name: 'Sri Wahyuni Lasale, S.E',
    username: 'sri.wahyuni',
    niy: '19901103 201604 2 002',
    role: 'Bendahara Sekolah',
    unit: 'Tata Usaha',
    access: 'Pengguna',
    phone: '0853-9821-4405',
    jamMasuk: '07:15 WITA',
    jamPulang: '15:00 WITA',
    hadirCount: 18,
    telatCount: 0,
    izinCount: 0,
    lastScan: '07:02 WITA',
    todayStatus: 'Tepat Waktu',
  },
  {
    id: 'staff-6',
    name: 'Ustadz Abdurrahman Mooduto, S.Pd.I',
    username: 'abdurrahman.mooduto',
    niy: '19870622 201408 1 003',
    role: 'Guru PAI & Bahasa Arab',
    unit: 'Guru',
    access: 'Pengguna',
    phone: '0852-5541-6620',
    jamMasuk: '07:15 WITA',
    jamPulang: '14:30 WITA',
    hadirCount: 19,
    telatCount: 0,
    izinCount: 0,
    lastScan: '07:06 WITA',
    todayStatus: 'Tepat Waktu',
  },
  {
    id: 'staff-7',
    name: 'Ustadzah Nurul Hidayah, S.Pd',
    username: 'nurul.hidayah',
    niy: '19910925 201701 2 005',
    role: 'Koordinator Tahfidz',
    unit: 'Guru',
    access: 'Pengguna',
    phone: '0852-4119-2034',
    jamMasuk: '07:15 WITA',
    jamPulang: '14:30 WITA',
    hadirCount: 18,
    telatCount: 0,
    izinCount: 0,
    lastScan: '06:58 WITA',
    todayStatus: 'Tepat Waktu',
  },
  {
    id: 'staff-8',
    name: 'Ustadzah Fatimah Azzahra, S.Pd',
    username: 'fatimah.azzahra',
    niy: '19940311 202001 2 009',
    role: 'Guru Kelas I B',
    unit: 'Guru',
    access: 'Pengguna',
    phone: '0852-4220-1187',
    jamMasuk: '07:15 WITA',
    jamPulang: '14:30 WITA',
    hadirCount: 18,
    telatCount: 0,
    izinCount: 0,
    lastScan: '06:47 WITA',
    todayStatus: 'Tepat Waktu',
  },
  {
    id: 'staff-9',
    name: 'Ustadz Hendra Pakaya, S.Pd',
    username: 'hendra.pakaya',
    niy: '19920518 201809 1 006',
    role: 'Guru PJOK',
    unit: 'Guru',
    access: 'Pengguna',
    phone: '0822-9100-5518',
    jamMasuk: '07:15 WITA',
    jamPulang: '14:30 WITA',
    hadirCount: 17,
    telatCount: 1,
    izinCount: 1,
    lastScan: '—',
    todayStatus: 'Tugas Dinas',
  },
  {
    id: 'staff-10',
    name: 'Nurlaila Mahmud, A.Md',
    username: 'nurlaila.mahmud',
    niy: '19960712 202201 2 010',
    role: 'Staf Perpustakaan & TU',
    unit: 'Tata Usaha',
    access: 'Pengguna',
    phone: '0852-4099-1234',
    jamMasuk: '07:15 WITA',
    jamPulang: '15:00 WITA',
    hadirCount: 17,
    telatCount: 0,
    izinCount: 1,
    lastScan: '—',
    todayStatus: 'Izin Sakit',
  },
  {
    id: 'staff-11',
    name: 'Ustadzah Dewi Kartika, S.Pd',
    username: 'dewi.kartika',
    niy: '19920518 201809 2 008',
    role: 'Guru Kelas III B',
    unit: 'Guru',
    access: 'Pengguna',
    phone: '0852-4321-7788',
    jamMasuk: '07:15 WITA',
    jamPulang: '14:30 WITA',
    hadirCount: 18,
    telatCount: 0,
    izinCount: 1,
    lastScan: '—',
    todayStatus: 'Tugas Dinas',
  },
];

const INITIAL_KIOSK_LOGS: KioskLogItem[] = [
  { id: 'log-1', name: 'Ustadzah Siti Rahmawati, S.Pd', role: 'Guru Kelas IV A', unit: 'Guru', time: '07:11 WITA', status: 'Tepat Waktu', session: 'masuk' },
  { id: 'log-2', name: 'Moh. Ridwan Hulopi, S.Kom', role: 'Staf Administrasi & IT', unit: 'Tata Usaha', time: '07:09 WITA', status: 'Tepat Waktu', session: 'masuk' },
  { id: 'log-3', name: 'Ustadz Abdurrahman Mooduto, S.Pd.I', role: 'Guru PAI & Bahasa Arab', unit: 'Guru', time: '07:06 WITA', status: 'Tepat Waktu', session: 'masuk' },
  { id: 'log-4', name: 'Sri Wahyuni Lasale, S.E', role: 'Bendahara Sekolah', unit: 'Tata Usaha', time: '07:02 WITA', status: 'Tepat Waktu', session: 'masuk' },
  { id: 'log-5', name: 'Ustadzah Nurul Hidayah, S.Pd', role: 'Koordinator Tahfidz', unit: 'Guru', time: '06:58 WITA', status: 'Tepat Waktu', session: 'masuk' },
  { id: 'log-6', name: 'Ustadz Ahmad Fauzi, S.Pd.I', role: 'Kepala Sekolah', unit: 'Guru', time: '06:51 WITA', status: 'Tepat Waktu', session: 'masuk' },
  { id: 'log-7', name: 'Zulkifli Huntua', role: 'Operator Dapodik', unit: 'Tata Usaha', time: '07:16 WITA', status: 'Terlambat', session: 'masuk' },
  { id: 'log-8', name: 'Ustadzah Fatimah Azzahra, S.Pd', role: 'Guru Kelas I B', unit: 'Guru', time: '06:47 WITA', status: 'Tepat Waktu', session: 'masuk' },
];

const INITIAL_HISTORY: HistoryItem[] = [
  { id: 'hist-1', date: 'Selasa, 15 Des 2026', masuk: '07:11 WITA', pulang: '—', lokasi: 'Dewan Guru', status: 'Tepat Waktu' },
  { id: 'hist-2', date: 'Senin, 14 Des 2026', masuk: '07:04 WITA', pulang: '14:35 WITA', lokasi: 'Dewan Guru', status: 'Tepat Waktu' },
  { id: 'hist-3', date: 'Jumat, 11 Des 2026', masuk: '07:18 WITA', pulang: '11:45 WITA', lokasi: 'Dewan Guru', status: 'Terlambat' },
  { id: 'hist-4', date: 'Kamis, 10 Des 2026', masuk: '06:57 WITA', pulang: '14:32 WITA', lokasi: 'Dewan Guru', status: 'Tepat Waktu' },
  { id: 'hist-5', date: 'Rabu, 09 Des 2026', masuk: '07:02 WITA', pulang: '14:30 WITA', lokasi: 'Dewan Guru', status: 'Tepat Waktu' },
  { id: 'hist-6', date: 'Selasa, 08 Des 2026', masuk: '06:55 WITA', pulang: '14:40 WITA', lokasi: 'Dewan Guru', status: 'Tepat Waktu' },
];

const DEFAULT_SCHEDULE: ScheduleConfig = {
  jamMasukStart: '06:30',
  batasTelat: '07:15',
  jamPulangStart: '14:30',
  jamPulangEnd: '16:00',
  soundEnabled: true,
};

const INITIAL_LEAVES: LeaveRecord[] = [
  {
    id: 'leave-1',
    name: 'Ustadz Hendra Pakaya, S.Pd',
    type: 'Tugas Dinas',
    note: 'Rapat KKG PJOK Kecamatan Marisa',
    dateLabel: '15 Des 2026',
    status: 'Disetujui',
    unit: 'Guru',
  },
  {
    id: 'leave-2',
    name: 'Nurlaila Mahmud, A.Md',
    type: 'Izin Sakit',
    note: 'Surat keterangan dokter (1 hari)',
    dateLabel: '15 Des 2026',
    status: 'Disetujui',
    unit: 'Tata Usaha',
  },
  {
    id: 'leave-3',
    name: 'Ustadzah Dewi Kartika, S.Pd',
    type: 'Tugas Dinas',
    note: 'Pendampingan Lomba Tahfidz Kabupaten',
    dateLabel: '15 Des 2026',
    status: 'Disetujui',
    unit: 'Guru',
  },
];

const PENDING_SIMULATION_QUEUE = [
  { name: 'Ustadz Hendra Pakaya, S.Pd', role: 'Guru PJOK', unit: 'Guru' as UnitKerja },
  { name: 'Nurlaila Mahmud, A.Md', role: 'Staf Perpustakaan & TU', unit: 'Tata Usaha' as UnitKerja },
  { name: 'Ustadzah Dewi Kartika, S.Pd', role: 'Guru Kelas III B', unit: 'Guru' as UnitKerja },
  { name: 'Ustadzah Rahmawati Yunus, S.Pd', role: 'Guru Kelas II A', unit: 'Guru' as UnitKerja },
  { name: 'Faisal Rahman, S.Pd.I', role: 'Guru Tahfidz', unit: 'Guru' as UnitKerja },
];

interface PersistedState {
  staffList: StaffMember[];
  kioskLogs: KioskLogItem[];
  personalHistory: HistoryItem[];
  leaveRecords: LeaveRecord[];
  hadirCount: number;
  totalSchoolStaff: number;
  kioskSession: KioskSession;
  kioskTheme: KioskTheme;
  primaryAdminName: string;
  rolePermissions: RolePermissions;
  currentUserId: string | null;
  scheduleConfig: ScheduleConfig;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        staffList: parsed.staffList ?? INITIAL_STAFF,
        kioskLogs: parsed.kioskLogs ?? INITIAL_KIOSK_LOGS,
        personalHistory: (parsed.personalHistory ?? INITIAL_HISTORY).map((item: HistoryItem) =>
          item.lokasi === 'Lobi Utama' || item.lokasi === 'Lobi Utama Sekolah'
            ? { ...item, lokasi: 'Dewan Guru' }
            : item
        ),
        leaveRecords: parsed.leaveRecords ?? INITIAL_LEAVES,
        hadirCount: typeof parsed.hadirCount === 'number' ? parsed.hadirCount : 31,
        totalSchoolStaff: typeof parsed.totalSchoolStaff === 'number' ? parsed.totalSchoolStaff : 38,
        kioskSession: parsed.kioskSession ?? 'masuk',
        kioskTheme: parsed.kioskTheme ?? 'standar',
        primaryAdminName: parsed.primaryAdminName ?? 'Admin Utama',
        rolePermissions: parsed.rolePermissions ?? {
          operator: true,
          kepalaSekolah: true,
          tataUsaha: true,
          guru: true,
        },
        currentUserId: parsed.currentUserId ?? null,
        scheduleConfig: {
          ...DEFAULT_SCHEDULE,
          ...(parsed.scheduleConfig ?? {}),
        },
      };
    }
  } catch {
    // ignore storage errors
  }

  return {
    staffList: INITIAL_STAFF,
    kioskLogs: INITIAL_KIOSK_LOGS,
    personalHistory: INITIAL_HISTORY,
    leaveRecords: INITIAL_LEAVES,
    hadirCount: 31,
    totalSchoolStaff: 38,
    kioskSession: 'masuk',
    kioskTheme: 'standar',
    primaryAdminName: 'Admin Utama',
    rolePermissions: {
      operator: true,
      kepalaSekolah: true,
      tataUsaha: true,
      guru: true,
    },
    currentUserId: null,
    scheduleConfig: DEFAULT_SCHEDULE,
  };
}

export interface CloudUserProfile {
  uid: string;
  email: string;
  displayName: string;
  access: AccessRole;
  staffId?: string;
  profileStatus: ProfileStatus;
  requestedName?: string;
  requestedNiy?: string;
  requestedRole?: string;
  requestedUnit?: UnitKerja;
  requestedRoleAccess?: Exclude<AccessRole, 'Admin Utama'>;
  approvalNote?: string;
}

function parseCloudUserProfile(
  uid: string,
  data: Record<string, unknown>,
  fallbackEmail: string,
  fallbackDisplayName: string,
  isBootstrapAdmin: boolean
): CloudUserProfile {
  let access: AccessRole =
    data.access === 'Admin Utama' ||
    data.access === 'Direktur Pendidikan' ||
    data.access === 'Pemantau' ||
    data.access === 'Pengguna'
      ? data.access
      : isBootstrapAdmin
      ? 'Admin Utama'
      : 'Pengguna';
  if (isBootstrapAdmin) {
    access = 'Admin Utama';
  }

  const staffId = typeof data.staffId === 'string' && data.staffId ? data.staffId : undefined;
  const rawStatus = data.profileStatus;
  let profileStatus: ProfileStatus;
  if (isBootstrapAdmin) {
    profileStatus = 'approved';
  } else if (
    rawStatus === 'incomplete' ||
    rawStatus === 'pending' ||
    rawStatus === 'approved' ||
    rawStatus === 'rejected'
  ) {
    profileStatus = rawStatus;
  } else if (access !== 'Pengguna' || staffId) {
    profileStatus = 'approved';
  } else {
    profileStatus = 'incomplete';
  }

  const requestedUnit: UnitKerja | undefined =
    data.requestedUnit === 'Yayasan'
      ? 'Yayasan'
      : data.requestedUnit === 'Tata Usaha'
      ? 'Tata Usaha'
      : data.requestedUnit === 'Guru'
      ? 'Guru'
      : undefined;

  const requestedRoleAccess: Exclude<AccessRole, 'Admin Utama'> | undefined =
    data.requestedRoleAccess === 'Direktur Pendidikan'
      ? 'Direktur Pendidikan'
      : data.requestedRoleAccess === 'Pemantau'
      ? 'Pemantau'
      : data.requestedRoleAccess === 'Pengguna'
      ? 'Pengguna'
      : undefined;

  return {
    uid,
    email: typeof data.email === 'string' && data.email ? data.email : fallbackEmail,
    displayName: clampStr(
      typeof data.displayName === 'string' && data.displayName
        ? data.displayName
        : fallbackDisplayName,
      120
    ),
    access,
    staffId,
    profileStatus,
    requestedName: typeof data.requestedName === 'string' ? data.requestedName : undefined,
    requestedNiy: typeof data.requestedNiy === 'string' ? data.requestedNiy : undefined,
    requestedRole: typeof data.requestedRole === 'string' ? data.requestedRole : undefined,
    requestedUnit,
    requestedRoleAccess,
    approvalNote: typeof data.approvalNote === 'string' ? data.approvalNote : undefined,
  };
}

export interface CloudActiveQrState {
  sessionCode: string;
  session: KioskSession;
  expiresAtMs: number;
}

const QR_ROTATION_SECONDS = 90;

interface AttendanceContextValue {
  staffList: StaffMember[];
  kioskLogs: KioskLogItem[];
  personalHistory: HistoryItem[];
  leaveRecords: LeaveRecord[];
  hadirCount: number;
  totalSchoolStaff: number;
  kioskSession: KioskSession;
  kioskTheme: KioskTheme;
  qrSeed: number;
  qrCountdown: number;
  qrSessionCode: string;
  primaryAdminName: string;
  rolePermissions: RolePermissions;
  scheduleConfig: ScheduleConfig;
  currentUser: StaffMember | null;
  lastScanResult: ScanConfirmation | null;
  authReady: boolean;
  firebaseUser: User | null;
  authEmail: string | null;
  isGoogleAuth: boolean;
  isCloudConnected: boolean;
  cloudSyncBusy: boolean;
  cloudUsers: CloudUserProfile[];
  cloudProfile: CloudUserProfile | null;
  needsProfileCompletion: boolean;
  cloudActiveQrCode: string | null;
  qrRotationSeconds: number;
  setKioskSession: (session: KioskSession) => void;
  setKioskTheme: (theme: KioskTheme) => void;
  refreshQR: () => string;
  publishKioskQr: (code: string, session: KioskSession) => Promise<void>;
  simulateKioskScan: () => void;
  loginEmployee: (username: string, nip: string) => { ok: boolean; error?: string; user?: StaffMember };
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string; access?: AccessRole }>;
  logoutEmployee: () => void;
  submitProfileOnboarding: (payload: {
    name: string;
    niy: string;
    role: string;
    unit: UnitKerja;
    requestedRoleAccess: Exclude<AccessRole, 'Admin Utama'>;
  }) => Promise<{ ok: boolean; message: string }>;
  approveCloudUser: (
    targetUid: string,
    access: AccessRole,
    linkStaffId: string
  ) => Promise<{ ok: boolean; message: string }>;
  rejectCloudUser: (
    targetUid: string,
    note: string
  ) => Promise<{ ok: boolean; message: string }>;
  seedCloudDemoData: () => Promise<{ ok: boolean; message: string }>;
  updateCloudUserRole: (
    targetUid: string,
    access: AccessRole,
    staffId?: string
  ) => Promise<{ ok: boolean; message: string }>;
  recordEmployeeScan: (manualCode?: string) => ScanConfirmation;
  validateAndRecordScan: (scannedCode: string) => {
    ok: boolean;
    error?: string;
    confirmation?: ScanConfirmation;
  };
  addLeaveRecord: (
    name: string,
    type: LeaveRecord['type'],
    note: string,
    options?: { dateLabel?: string; status?: LeaveStatus; unit?: UnitKerja }
  ) => void;
  updateLeaveStatus: (id: string, status: LeaveStatus) => void;
  updateScheduleConfig: (patch: Partial<ScheduleConfig>) => void;
  saveStaffMember: (
    data: { name: string; niy: string; role: string; unit: UnitKerja; access: AccessRole },
    editId?: string
  ) => void;
  deleteStaffMember: (id: string) => void;
  setPrimaryAdmin: (name: string) => void;
  updateRolePermission: (key: keyof RolePermissions, value: boolean) => void;
}

const AttendanceContext = createContext<AttendanceContextValue | null>(null);

function formatWitaTime(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} WITA`;
}

function formatIndonesianDateShort(date: Date): string {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${days[date.getDay()]}, ${String(date.getDate()).padStart(2, '0')} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function isPastCutoff(now: Date, hhmm: string): boolean {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return false;
  return now.getHours() * 60 + now.getMinutes() > h * 60 + m;
}

function safeId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function clampStr(val: string, max: number, fallback = '-'): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return fallback.slice(0, max);
  return trimmed.slice(0, max);
}

function isValidHHMM(val: string): boolean {
  return /^[0-2][0-9]:[0-5][0-9]$/.test(val);
}

export function AttendanceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [qrSeed, setQrSeed] = useState<number>(712);
  const [qrCountdown, setQrCountdown] = useState<number>(QR_ROTATION_SECONDS);
  const [simIndex, setSimIndex] = useState<number>(0);
  const [lastScanResult, setLastScanResult] = useState<ScanConfirmation | null>(null);

  const [authReady, setAuthReady] = useState<boolean>(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudProfile, setCloudProfile] = useState<CloudUserProfile | null>(null);
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(false);
  const [cloudSyncBusy, setCloudSyncBusy] = useState<boolean>(false);
  const [cloudUsers, setCloudUsers] = useState<CloudUserProfile[]>([]);
  const [cloudActiveQr, setCloudActiveQr] = useState<CloudActiveQrState | null>(null);

  const staffOwnerMapRef = useRef<Record<string, string>>({});
  const stateRef = useRef<PersistedState>(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const persist = useCallback((next: PersistedState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      if ('BroadcastChannel' in window) {
        const ch = new BroadcastChannel(CHANNEL_NAME);
        ch.postMessage(next);
        ch.close();
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const updateState = useCallback(
    (updater: (prev: PersistedState) => PersistedState) => {
      setState((prev) => {
        const next = updater(prev);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  useEffect(() => {
    if (!('BroadcastChannel' in window)) return;
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = (event) => {
      if (event.data) {
        setState(event.data);
      }
    };
    return () => ch.close();
  }, []);

  // Firebase Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setFirebaseUser(null);
        setCloudProfile(null);
        setCloudUsers([]);
        setCloudActiveQr(null);
        setIsCloudConnected(false);
        setAuthReady(true);
        return;
      }

      setFirebaseUser(user);

      if (!user.emailVerified) {
        setCloudProfile(null);
        setIsCloudConnected(false);
        setAuthReady(true);
        return;
      }

      const email = (user.email ?? '').trim().toLowerCase();
      const isBootstrapAdmin = email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
      const userDocRef = doc(db, 'users', user.uid);

      try {
        const snap = await getDoc(userDocRef);
        const fallbackDisplayName = clampStr(
          user.displayName || (isBootstrapAdmin ? 'Admin Utama Sekolah' : email.split('@')[0]),
          120
        );
        if (snap.exists()) {
          const data = snap.data() as Record<string, unknown>;
          setCloudProfile(
            parseCloudUserProfile(user.uid, data, email, fallbackDisplayName, isBootstrapAdmin)
          );
        } else {
          const access: AccessRole = isBootstrapAdmin ? 'Admin Utama' : 'Pengguna';
          const profileStatus: ProfileStatus = isBootstrapAdmin ? 'approved' : 'incomplete';
          await setDoc(userDocRef, {
            uid: user.uid,
            email: clampStr(user.email || email, 200),
            displayName: fallbackDisplayName,
            access,
            profileStatus,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setCloudProfile({
            uid: user.uid,
            email: user.email || email,
            displayName: fallbackDisplayName,
            access,
            profileStatus,
          });
        }
        setIsCloudConnected(true);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // Real-time listener on own user profile so approval/rejection reflects immediately
  useEffect(() => {
    if (!authReady || !firebaseUser?.emailVerified) return;
    const email = (firebaseUser.email ?? '').trim().toLowerCase();
    const isBootstrapAdmin = email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    const fallbackDisplayName = clampStr(
      firebaseUser.displayName || (isBootstrapAdmin ? 'Admin Utama Sekolah' : email.split('@')[0]),
      120
    );
    const unsub = onSnapshot(
      doc(db, 'users', firebaseUser.uid),
      (snap) => {
        if (!snap.exists()) return;
        const parsed = parseCloudUserProfile(
          firebaseUser.uid,
          snap.data() as Record<string, unknown>,
          email,
          fallbackDisplayName,
          isBootstrapAdmin
        );
        setCloudProfile((prev) => {
          if (
            prev &&
            prev.uid === parsed.uid &&
            prev.displayName === parsed.displayName &&
            prev.access === parsed.access &&
            prev.staffId === parsed.staffId &&
            prev.profileStatus === parsed.profileStatus &&
            prev.requestedName === parsed.requestedName &&
            prev.requestedNiy === parsed.requestedNiy &&
            prev.requestedRole === parsed.requestedRole &&
            prev.requestedUnit === parsed.requestedUnit &&
            prev.requestedRoleAccess === parsed.requestedRoleAccess &&
            prev.approvalNote === parsed.approvalNote
          ) {
            return prev;
          }
          return parsed;
        });
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`)
    );
    return () => unsub();
  }, [authReady, firebaseUser]);

  // Bounded Firestore real-time listeners gated on verified auth
  useEffect(() => {
    if (!authReady || !firebaseUser?.emailVerified || !cloudProfile) return;

    const uid = firebaseUser.uid;
    const isPrivileged =
      cloudProfile.access === 'Admin Utama' ||
      cloudProfile.access === 'Direktur Pendidikan' ||
      cloudProfile.access === 'Pemantau';

    const unsubscribers: Array<() => void> = [];

    // 1. School settings
    const settingsRef = doc(db, 'settings', 'school');
    unsubscribers.push(
      onSnapshot(
        settingsRef,
        (snap) => {
          if (!snap.exists()) return;
          const d = snap.data();
          updateState((prev) => ({
            ...prev,
            kioskSession: d.kioskSession === 'pulang' ? 'pulang' : 'masuk',
            kioskTheme:
              d.kioskTheme === 'hijau-kontras' ||
              d.kioskTheme === 'marun-emas' ||
              d.kioskTheme === 'mode-gelap'
                ? d.kioskTheme
                : 'standar',
            primaryAdminName:
              typeof d.primaryAdminName === 'string' && d.primaryAdminName.trim()
                ? d.primaryAdminName
                : prev.primaryAdminName,
            totalSchoolStaff:
              typeof d.totalSchoolStaff === 'number' && d.totalSchoolStaff >= 1
                ? d.totalSchoolStaff
                : prev.totalSchoolStaff,
            rolePermissions: d.rolePermissions
              ? {
                  operator: Boolean(d.rolePermissions.operator),
                  kepalaSekolah: Boolean(d.rolePermissions.kepalaSekolah),
                  tataUsaha: Boolean(d.rolePermissions.tataUsaha),
                  guru: Boolean(d.rolePermissions.guru),
                }
              : prev.rolePermissions,
            scheduleConfig: {
              jamMasukStart: isValidHHMM(d.jamMasukStart)
                ? d.jamMasukStart
                : prev.scheduleConfig.jamMasukStart,
              batasTelat: isValidHHMM(d.batasTelat) ? d.batasTelat : prev.scheduleConfig.batasTelat,
              jamPulangStart: isValidHHMM(d.jamPulangStart)
                ? d.jamPulangStart
                : prev.scheduleConfig.jamPulangStart,
              jamPulangEnd: isValidHHMM(d.jamPulangEnd)
                ? d.jamPulangEnd
                : prev.scheduleConfig.jamPulangEnd,
              soundEnabled:
                typeof d.soundEnabled === 'boolean'
                  ? d.soundEnabled
                  : prev.scheduleConfig.soundEnabled,
            },
          }));
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'settings/school')
      )
    );

    // 2. Staff list
    const staffQuery = isPrivileged
      ? query(collection(db, 'staff'), limit(100))
      : query(collection(db, 'staff'), where('ownerUid', '==', uid), limit(100));

    unsubscribers.push(
      onSnapshot(
        staffQuery,
        (snapshot) => {
          if (snapshot.empty) return;
          const nextStaff: StaffMember[] = [];
          const ownerMap: Record<string, string> = {};
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            ownerMap[docSnap.id] = typeof d.ownerUid === 'string' ? d.ownerUid : '';
            nextStaff.push({
              id: docSnap.id,
              name: String(d.name ?? ''),
              username: String(d.username ?? ''),
              niy: String(d.niy ?? ''),
              role: String(d.role ?? ''),
              unit:
                d.unit === 'Yayasan'
                  ? 'Yayasan'
                  : d.unit === 'Tata Usaha'
                  ? 'Tata Usaha'
                  : 'Guru',
              access:
                d.access === 'Admin Utama' ||
                d.access === 'Direktur Pendidikan' ||
                d.access === 'Pemantau'
                  ? d.access
                  : 'Pengguna',
              phone: '—',
              jamMasuk: String(d.jamMasuk ?? '07:15 WITA'),
              jamPulang: String(d.jamPulang ?? '14:30 WITA'),
              hadirCount: typeof d.hadirCount === 'number' ? d.hadirCount : 0,
              telatCount: typeof d.telatCount === 'number' ? d.telatCount : 0,
              izinCount: typeof d.izinCount === 'number' ? d.izinCount : 0,
              lastScan: String(d.lastScan ?? '—'),
              todayStatus: d.todayStatus ?? 'Belum Absen',
            });
          });
          staffOwnerMapRef.current = ownerMap;
          updateState((prev) => ({ ...prev, staffList: nextStaff }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'staff')
      )
    );

    // 3. Attendance logs
    const logsQuery = isPrivileged
      ? query(collection(db, 'attendance_logs'), limit(100))
      : query(collection(db, 'attendance_logs'), where('ownerUid', '==', uid), limit(100));

    unsubscribers.push(
      onSnapshot(
        logsQuery,
        (snapshot) => {
          if (snapshot.empty) return;
          const logs: Array<KioskLogItem & { ts: number }> = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            const ts = d.createdAt?.toMillis ? d.createdAt.toMillis() : 0;
            logs.push({
              id: docSnap.id,
              staffId: typeof d.staffId === 'string' ? d.staffId : undefined,
              name: String(d.name ?? ''),
              role: String(d.role ?? ''),
              unit:
                d.unit === 'Yayasan'
                  ? 'Yayasan'
                  : d.unit === 'Tata Usaha'
                  ? 'Tata Usaha'
                  : 'Guru',
              time: String(d.time ?? ''),
              dateLabel: typeof d.dateLabel === 'string' ? d.dateLabel : undefined,
              status: d.status === 'Terlambat' ? 'Terlambat' : 'Tepat Waktu',
              session: d.session === 'pulang' ? 'pulang' : 'masuk',
              ts,
            });
          });
          logs.sort((a, b) => b.ts - a.ts);
          updateState((prev) => ({
            ...prev,
            kioskLogs: logs.slice(0, 100).map(({ ts: _ts, ...rest }) => rest),
          }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'attendance_logs')
      )
    );

    // 4. Leave requests
    const leaveQuery = isPrivileged
      ? query(collection(db, 'leave_requests'), limit(100))
      : query(collection(db, 'leave_requests'), where('ownerUid', '==', uid), limit(100));

    unsubscribers.push(
      onSnapshot(
        leaveQuery,
        (snapshot) => {
          if (snapshot.empty) return;
          const rows: Array<LeaveRecord & { ts: number }> = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            const ts = d.createdAt?.toMillis ? d.createdAt.toMillis() : 0;
            rows.push({
              id: docSnap.id,
              name: String(d.name ?? ''),
              type:
                d.type === 'Izin Sakit' || d.type === 'Izin Pribadi' ? d.type : 'Tugas Dinas',
              note: String(d.note ?? ''),
              dateLabel: String(d.dateLabel ?? ''),
              status:
                d.status === 'Disetujui' || d.status === 'Ditolak' ? d.status : 'Menunggu',
              unit:
                d.unit === 'Yayasan'
                  ? 'Yayasan'
                  : d.unit === 'Tata Usaha'
                  ? 'Tata Usaha'
                  : 'Guru',
              ts,
            });
          });
          rows.sort((a, b) => b.ts - a.ts);
          updateState((prev) => ({
            ...prev,
            leaveRecords: rows.map(({ ts: _ts, ...rest }) => rest),
          }));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'leave_requests')
      )
    );

    // 5. Cloud active Kiosk QR state (read by all verified devices for cross-device validation)
    const kioskStateRef = doc(db, 'kiosk_state', 'active');
    unsubscribers.push(
      onSnapshot(
        kioskStateRef,
        (snap) => {
          if (!snap.exists()) {
            setCloudActiveQr(null);
            return;
          }
          const d = snap.data();
          if (typeof d.sessionCode === 'string' && d.sessionCode.trim()) {
            setCloudActiveQr({
              sessionCode: d.sessionCode.trim(),
              session: d.session === 'pulang' ? 'pulang' : 'masuk',
              expiresAtMs: typeof d.expiresAtMs === 'number' ? d.expiresAtMs : 0,
            });
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'kiosk_state/active')
      )
    );

    // 6. Registered Google users list (Admin Utama only)
    if (cloudProfile.access === 'Admin Utama') {
      const usersQuery = query(collection(db, 'users'), limit(100));
      unsubscribers.push(
        onSnapshot(
          usersQuery,
          (snapshot) => {
            const list: CloudUserProfile[] = [];
            snapshot.forEach((docSnap) => {
              const d = docSnap.data() as Record<string, unknown>;
              const emailStr = String(d.email ?? '');
              const isRowBootstrap =
                emailStr.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
              list.push(
                parseCloudUserProfile(
                  docSnap.id,
                  d,
                  emailStr,
                  String(d.displayName ?? emailStr.split('@')[0] ?? 'Tanpa Nama'),
                  isRowBootstrap
                )
              );
            });
            list.sort((a, b) => a.email.localeCompare(b.email));
            setCloudUsers(list);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'users')
        )
      );
    } else {
      setCloudUsers([]);
    }

    return () => {
      unsubscribers.forEach((fn) => fn());
    };
  }, [authReady, firebaseUser, cloudProfile, updateState]);

  const refreshQR = useCallback((): string => {
    const nextSeed = Math.floor(1000 + Math.random() * 8999);
    setQrSeed(nextSeed);
    setQrCountdown(QR_ROTATION_SECONDS);
    const pfx = stateRef.current.kioskSession === 'masuk' ? 'AIZ-PG' : 'AIZ-SR';
    return `${pfx}-261215-${String(nextSeed).padStart(4, '0')}`;
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setQrCountdown((prev) => {
        if (prev <= 1) {
          setQrSeed(Math.floor(1000 + Math.random() * 8999));
          return QR_ROTATION_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const prefix = state.kioskSession === 'masuk' ? 'AIZ-PG' : 'AIZ-SR';
  const qrSessionCode = `${prefix}-261215-${String(qrSeed).padStart(4, '0')}`;

  const publishKioskQr = useCallback(
    async (code: string, session: KioskSession) => {
      if (!firebaseUser?.emailVerified || cloudProfile?.access !== 'Admin Utama') return;
      const safeCode = clampStr(code, 40);
      if (safeCode.length < 6) return;
      try {
        await setDoc(doc(db, 'kiosk_state', 'active'), {
          sessionCode: safeCode,
          session,
          expiresAtMs: Date.now() + (QR_ROTATION_SECONDS + 30) * 1000,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'kiosk_state/active');
      }
    },
    [firebaseUser, cloudProfile]
  );

  const submitProfileOnboarding = useCallback(
    async (payload: {
      name: string;
      niy: string;
      role: string;
      unit: UnitKerja;
      requestedRoleAccess: Exclude<AccessRole, 'Admin Utama'>;
    }): Promise<{ ok: boolean; message: string }> => {
      if (!firebaseUser?.emailVerified) {
        return { ok: false, message: 'Sesi login Google tidak ditemukan. Silakan masuk ulang.' };
      }
      const cleanName = clampStr(payload.name, 140);
      const cleanDisplayName = clampStr(payload.name, 120);
      const cleanNiy = clampStr(payload.niy, 40);
      const cleanRole = clampStr(payload.role, 100);
      if (!cleanName || !cleanNiy || !cleanRole) {
        return { ok: false, message: 'Nama lengkap, NIY/NIP, dan jabatan wajib diisi.' };
      }
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          displayName: cleanDisplayName,
          requestedName: cleanName,
          requestedNiy: cleanNiy,
          requestedRole: cleanRole,
          requestedUnit: payload.unit,
          requestedRoleAccess: payload.requestedRoleAccess,
          profileStatus: 'pending',
          updatedAt: serverTimestamp(),
        });
        setCloudProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: cleanDisplayName,
                requestedName: cleanName,
                requestedNiy: cleanNiy,
                requestedRole: cleanRole,
                requestedUnit: payload.unit,
                requestedRoleAccess: payload.requestedRoleAccess,
                profileStatus: 'pending',
              }
            : prev
        );
        return {
          ok: true,
          message: 'Pengajuan profil berhasil dikirim dan menunggu persetujuan Admin Utama.',
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        return { ok: false, message: 'Gagal mengirim pengajuan profil. Silakan coba kembali.' };
      }
    },
    [firebaseUser]
  );

  const approveCloudUser = useCallback(
    async (
      targetUid: string,
      access: AccessRole,
      linkStaffId: string
    ): Promise<{ ok: boolean; message: string }> => {
      if (!firebaseUser?.emailVerified || cloudProfile?.access !== 'Admin Utama') {
        return { ok: false, message: 'Hanya Admin Utama yang dapat menyetujui akun.' };
      }
      const target = cloudUsers.find((u) => u.uid === targetUid);
      if (!target) {
        return { ok: false, message: 'Akun Google tidak ditemukan.' };
      }
      const finalName = clampStr(target.requestedName || target.displayName || target.email.split('@')[0], 140);
      const finalNiy = clampStr(target.requestedNiy || '—', 40, '—');
      const finalRole = clampStr(
        target.requestedRole ||
          (access === 'Direktur Pendidikan'
            ? 'Direktur Pendidikan'
            : access === 'Pemantau'
            ? 'Kepala Sekolah'
            : access === 'Admin Utama'
            ? 'Operator Sekolah'
            : 'Guru / Staf'),
        100
      );
      const finalUnit: UnitKerja =
        target.requestedUnit ||
        (access === 'Direktur Pendidikan'
          ? 'Yayasan'
          : access === 'Admin Utama'
          ? 'Tata Usaha'
          : 'Guru');

      try {
        let resolvedStaffId = '';
        if (linkStaffId && linkStaffId !== '__create__') {
          resolvedStaffId = safeId(linkStaffId, 'staff');
          await updateDoc(doc(db, 'staff', resolvedStaffId), {
            ownerUid: targetUid,
            access,
            updatedAt: serverTimestamp(),
          });
        } else if (target.staffId) {
          resolvedStaffId = safeId(target.staffId, 'staff');
          await updateDoc(doc(db, 'staff', resolvedStaffId), {
            ownerUid: targetUid,
            access,
            updatedAt: serverTimestamp(),
          });
        } else {
          resolvedStaffId = safeId(`staff-${targetUid.slice(0, 12)}-${Date.now()}`, 'staff');
          const slug = finalName
            .replace(/^(Ustadzah|Ustadz|Moh\.|Hj\.|H\.)\s+/i, '')
            .replace(/,.*$/, '')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, '')
            .split(/\s+/)
            .slice(0, 2)
            .join('.');
          const sc = stateRef.current.scheduleConfig;
          const newRecord: StaffMember = {
            id: resolvedStaffId,
            name: finalName,
            username: clampStr(slug || target.email.split('@')[0], 80),
            niy: finalNiy,
            role: finalRole,
            unit: finalUnit,
            access,
            phone: '—',
            jamMasuk: `${sc.batasTelat} WITA`,
            jamPulang: finalUnit === 'Tata Usaha' ? `${sc.jamPulangEnd} WITA` : `${sc.jamPulangStart} WITA`,
            hadirCount: 0,
            telatCount: 0,
            izinCount: 0,
            lastScan: '—',
            todayStatus: 'Belum Absen',
          };
          await setDoc(doc(db, 'staff', resolvedStaffId), {
            id: newRecord.id,
            name: newRecord.name,
            username: newRecord.username,
            niy: newRecord.niy,
            role: newRecord.role,
            unit: newRecord.unit,
            access: newRecord.access,
            jamMasuk: newRecord.jamMasuk,
            jamPulang: newRecord.jamPulang,
            hadirCount: 0,
            telatCount: 0,
            izinCount: 0,
            lastScan: '—',
            todayStatus: 'Belum Absen',
            ownerUid: targetUid,
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'staff', resolvedStaffId, 'private', 'contact'), {
            phone: '—',
            ownerUid: targetUid,
            updatedAt: serverTimestamp(),
          });
          staffOwnerMapRef.current[resolvedStaffId] = targetUid;
        }

        await updateDoc(doc(db, 'users', targetUid), {
          displayName: clampStr(finalName, 120),
          access,
          staffId: resolvedStaffId,
          profileStatus: 'approved',
          approvalNote: '',
          updatedAt: serverTimestamp(),
        });

        return {
          ok: true,
          message: `Akun ${finalName} (${target.email}) telah disetujui sebagai ${access}.`,
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
        return { ok: false, message: 'Gagal menyetujui akun. Silakan coba kembali.' };
      }
    },
    [firebaseUser, cloudProfile, cloudUsers]
  );

  const rejectCloudUser = useCallback(
    async (targetUid: string, note: string): Promise<{ ok: boolean; message: string }> => {
      if (!firebaseUser?.emailVerified || cloudProfile?.access !== 'Admin Utama') {
        return { ok: false, message: 'Hanya Admin Utama yang dapat menolak pengajuan.' };
      }
      const target = cloudUsers.find((u) => u.uid === targetUid);
      if (!target) {
        return { ok: false, message: 'Akun Google tidak ditemukan.' };
      }
      try {
        await updateDoc(doc(db, 'users', targetUid), {
          profileStatus: 'rejected',
          approvalNote: clampStr(note, 200, 'Mohon periksa kembali data profil Anda lalu kirim ulang.'),
          updatedAt: serverTimestamp(),
        });
        return {
          ok: true,
          message: `Pengajuan ${target.email} dikembalikan untuk diperbaiki.`,
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
        return { ok: false, message: 'Gagal memperbarui status pengajuan.' };
      }
    },
    [firebaseUser, cloudProfile, cloudUsers]
  );

  const updateCloudUserRole = useCallback(
    async (
      targetUid: string,
      access: AccessRole,
      staffId?: string
    ): Promise<{ ok: boolean; message: string }> => {
      if (!firebaseUser?.emailVerified || cloudProfile?.access !== 'Admin Utama') {
        return { ok: false, message: 'Hanya Admin Utama yang dapat mengubah peran akun.' };
      }
      const target = cloudUsers.find((u) => u.uid === targetUid);
      if (!target) {
        return { ok: false, message: 'Akun Google tidak ditemukan.' };
      }
      if (
        target.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
        access !== 'Admin Utama'
      ) {
        return {
          ok: false,
          message: 'Akun Admin Utama utama tidak dapat diturunkan perannya.',
        };
      }
      const nextStaffId = staffId ? safeId(staffId, 'staff') : '';
      try {
        await updateDoc(doc(db, 'users', targetUid), {
          displayName: clampStr(target.displayName || target.email.split('@')[0], 120),
          access,
          staffId: nextStaffId,
          updatedAt: serverTimestamp(),
        });
        if (nextStaffId) {
          await updateDoc(doc(db, 'staff', nextStaffId), {
            ownerUid: targetUid,
            updatedAt: serverTimestamp(),
          });
        }
        return {
          ok: true,
          message: `Peran ${target.email} diperbarui menjadi ${access}.`,
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
        return { ok: false, message: 'Gagal memperbarui peran akun ke cloud.' };
      }
    },
    [firebaseUser, cloudProfile, cloudUsers]
  );

  const syncSettingsToCloud = useCallback(
    async (next: PersistedState) => {
      if (!firebaseUser?.emailVerified || cloudProfile?.access !== 'Admin Utama') return;
      const sc = next.scheduleConfig;
      try {
        await setDoc(doc(db, 'settings', 'school'), {
          jamMasukStart: isValidHHMM(sc.jamMasukStart) ? sc.jamMasukStart : '06:30',
          batasTelat: isValidHHMM(sc.batasTelat) ? sc.batasTelat : '07:15',
          jamPulangStart: isValidHHMM(sc.jamPulangStart) ? sc.jamPulangStart : '14:30',
          jamPulangEnd: isValidHHMM(sc.jamPulangEnd) ? sc.jamPulangEnd : '16:00',
          soundEnabled: Boolean(sc.soundEnabled),
          primaryAdminName: clampStr(next.primaryAdminName, 120, 'Admin Utama'),
          totalSchoolStaff: Math.min(1000, Math.max(1, Math.round(next.totalSchoolStaff))),
          kioskSession: next.kioskSession === 'pulang' ? 'pulang' : 'masuk',
          kioskTheme: next.kioskTheme,
          rolePermissions: {
            operator: Boolean(next.rolePermissions.operator),
            kepalaSekolah: Boolean(next.rolePermissions.kepalaSekolah),
            tataUsaha: Boolean(next.rolePermissions.tataUsaha),
            guru: Boolean(next.rolePermissions.guru),
          },
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'settings/school');
      }
    },
    [firebaseUser, cloudProfile]
  );

  const setKioskSession = useCallback(
    (session: KioskSession) => {
      const next = { ...stateRef.current, kioskSession: session };
      updateState(() => next);
      void syncSettingsToCloud(next);
      refreshQR();
    },
    [updateState, syncSettingsToCloud, refreshQR]
  );

  const setKioskTheme = useCallback(
    (theme: KioskTheme) => {
      const next = { ...stateRef.current, kioskTheme: theme };
      updateState(() => next);
      void syncSettingsToCloud(next);
    },
    [updateState, syncSettingsToCloud]
  );

  const simulateKioskScan = useCallback(() => {
    const candidate = PENDING_SIMULATION_QUEUE[simIndex % PENDING_SIMULATION_QUEUE.length];
    setSimIndex((i) => i + 1);
    const now = new Date();
    const nowStr = formatWitaTime(now);
    const dateLabel = formatIndonesianDateShort(now);
    const prevSnap = stateRef.current;
    const status: 'Tepat Waktu' | 'Terlambat' =
      prevSnap.kioskSession === 'masuk' && isPastCutoff(now, prevSnap.scheduleConfig.batasTelat)
        ? 'Terlambat'
        : 'Tepat Waktu';
    const logId = `log-${Date.now()}`;

    updateState((prev) => {
      if (prev.scheduleConfig.soundEnabled) {
        playScanChime(status);
      }

      const newLog: KioskLogItem = {
        id: logId,
        name: candidate.name,
        role: candidate.role,
        unit: candidate.unit,
        time: nowStr,
        status,
        session: prev.kioskSession,
      };
      const updatedStaff = prev.staffList.map((s) =>
        s.name === candidate.name
          ? {
              ...s,
              lastScan: nowStr,
              todayStatus: status,
              hadirCount: Math.min(19, s.hadirCount + 1),
              telatCount: status === 'Terlambat' ? s.telatCount + 1 : s.telatCount,
            }
          : s
      );
      return {
        ...prev,
        kioskLogs: [newLog, ...prev.kioskLogs].slice(0, 12),
        hadirCount: Math.min(prev.totalSchoolStaff, prev.hadirCount + 1),
        staffList: updatedStaff,
      };
    });

    if (firebaseUser?.emailVerified && cloudProfile?.access === 'Admin Utama') {
      const matched = prevSnap.staffList.find((s) => s.name === candidate.name);
      const staffId = safeId(matched?.id ?? candidate.name.toLowerCase(), 'staff');
      void setDoc(doc(db, 'attendance_logs', logId), {
        staffId,
        name: clampStr(candidate.name, 140),
        role: clampStr(candidate.role, 100),
        unit: candidate.unit,
        time: clampStr(nowStr, 20),
        dateLabel: clampStr(dateLabel, 40),
        status,
        session: prevSnap.kioskSession,
        lokasi: 'Dewan Guru',
        sessionCode: clampStr(qrSessionCode, 40),
        ownerUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.CREATE, `attendance_logs/${logId}`));
    }

    refreshQR();
  }, [simIndex, updateState, refreshQR, firebaseUser, cloudProfile, qrSessionCode]);

  const loginEmployee = useCallback(
    (username: string, nip: string) => {
      const cleanUser = username.trim().toLowerCase();
      const cleanNip = nip.replace(/\s+/g, '').trim();

      if (!cleanUser || !cleanNip) {
        return { ok: false, error: 'Username dan NIP wajib diisi.' };
      }

      const matched = state.staffList.find((s) => {
        const sNip = s.niy.replace(/\s+/g, '');
        return (
          (s.username.toLowerCase() === cleanUser ||
            s.name.toLowerCase().includes(cleanUser)) &&
          sNip === cleanNip
        );
      });

      if (!matched) {
        return {
          ok: false,
          error:
            'Username atau NIP tidak cocok dengan data Operator Sekolah. Periksa kembali penulisan Username dan NIP Anda.',
        };
      }

      updateState((prev) => ({ ...prev, currentUserId: matched.id }));
      return { ok: true, user: matched };
    },
    [state.staffList, updateState]
  );

  const loginWithGoogle = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
    access?: AccessRole;
  }> => {
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const user = credential.user;
      if (!user.emailVerified) {
        return {
          ok: false,
          error: 'Email akun Google Anda belum terverifikasi.',
        };
      }
      const email = (user.email ?? '').trim().toLowerCase();
      const isBootstrapAdmin = email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
      const userDocRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userDocRef);

      const fallbackDisplayName = clampStr(
        user.displayName || (isBootstrapAdmin ? 'Admin Utama Sekolah' : email.split('@')[0]),
        120
      );
      let nextProfile: CloudUserProfile;

      if (snap.exists()) {
        nextProfile = parseCloudUserProfile(
          user.uid,
          snap.data() as Record<string, unknown>,
          email,
          fallbackDisplayName,
          isBootstrapAdmin
        );
      } else {
        const access: AccessRole = isBootstrapAdmin ? 'Admin Utama' : 'Pengguna';
        const profileStatus: ProfileStatus = isBootstrapAdmin ? 'approved' : 'incomplete';
        await setDoc(userDocRef, {
          uid: user.uid,
          email: clampStr(user.email || email, 200),
          displayName: fallbackDisplayName,
          access,
          profileStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        nextProfile = {
          uid: user.uid,
          email: user.email || email,
          displayName: fallbackDisplayName,
          access,
          profileStatus,
        };
      }

      setFirebaseUser(user);
      setCloudProfile(nextProfile);
      setIsCloudConnected(true);
      return { ok: true, access: nextProfile.access };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        return { ok: false, error: 'Jendela login Google ditutup sebelum selesai.' };
      }
      if (code === 'auth/popup-blocked') {
        return {
          ok: false,
          error: 'Popup login diblokir oleh browser. Izinkan popup lalu coba lagi.',
        };
      }
      return {
        ok: false,
        error: 'Gagal masuk dengan Google. Periksa koneksi internet dan coba kembali.',
      };
    }
  }, []);

  const logoutEmployee = useCallback(() => {
    updateState((prev) => ({ ...prev, currentUserId: null }));
    setCloudProfile(null);
    setIsCloudConnected(false);
    if (auth.currentUser) {
      void signOut(auth);
    }
  }, [updateState]);

  const seedCloudDemoData = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (!firebaseUser?.emailVerified || cloudProfile?.access !== 'Admin Utama') {
      return { ok: false, message: 'Hanya Admin Utama yang dapat menyinkronkan data ke cloud.' };
    }

    setCloudSyncBusy(true);
    try {
      const batch = writeBatch(db);
      const snap = stateRef.current;
      const sc = snap.scheduleConfig;

      batch.set(doc(db, 'settings', 'school'), {
        jamMasukStart: isValidHHMM(sc.jamMasukStart) ? sc.jamMasukStart : '06:30',
        batasTelat: isValidHHMM(sc.batasTelat) ? sc.batasTelat : '07:15',
        jamPulangStart: isValidHHMM(sc.jamPulangStart) ? sc.jamPulangStart : '14:30',
        jamPulangEnd: isValidHHMM(sc.jamPulangEnd) ? sc.jamPulangEnd : '16:00',
        soundEnabled: Boolean(sc.soundEnabled),
        primaryAdminName: clampStr(snap.primaryAdminName, 120, 'Admin Utama'),
        totalSchoolStaff: Math.min(1000, Math.max(1, snap.staffList.length || 38)),
        kioskSession: snap.kioskSession === 'pulang' ? 'pulang' : 'masuk',
        kioskTheme: snap.kioskTheme,
        rolePermissions: {
          operator: Boolean(snap.rolePermissions.operator),
          kepalaSekolah: Boolean(snap.rolePermissions.kepalaSekolah),
          tataUsaha: Boolean(snap.rolePermissions.tataUsaha),
          guru: Boolean(snap.rolePermissions.guru),
        },
        updatedAt: serverTimestamp(),
      });

      const staffToSeed = snap.staffList.length > 0 ? snap.staffList : INITIAL_STAFF;
      for (const s of staffToSeed) {
        const sid = safeId(s.id, 'staff');
        const ownerUid =
          s.access === 'Admin Utama' ? firebaseUser.uid : staffOwnerMapRef.current[sid] ?? '';
        batch.set(doc(db, 'staff', sid), {
          id: sid,
          name: clampStr(s.name, 140),
          username: clampStr(s.username, 80),
          niy: clampStr(s.niy, 40),
          role: clampStr(s.role, 100),
          unit:
            s.unit === 'Yayasan'
              ? 'Yayasan'
              : s.unit === 'Tata Usaha'
              ? 'Tata Usaha'
              : 'Guru',
          access:
            s.access === 'Admin Utama' ||
            s.access === 'Direktur Pendidikan' ||
            s.access === 'Pemantau'
              ? s.access
              : 'Pengguna',
          jamMasuk: clampStr(s.jamMasuk, 20, '07:15 WITA'),
          jamPulang: clampStr(s.jamPulang, 20, '14:30 WITA'),
          hadirCount: Math.min(366, Math.max(0, Math.round(s.hadirCount))),
          telatCount: Math.min(366, Math.max(0, Math.round(s.telatCount))),
          izinCount: Math.min(366, Math.max(0, Math.round(s.izinCount))),
          lastScan: clampStr(s.lastScan, 30, '—'),
          todayStatus: s.todayStatus,
          ownerUid,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'staff', sid, 'private', 'contact'), {
          phone: clampStr(s.phone || '0852-4000-0000', 30, '—'),
          ownerUid,
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      return {
        ok: true,
        message: `${staffToSeed.length} data pegawai & pengaturan sekolah berhasil disinkronkan ke cloud.`,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch:seed');
    } finally {
      setCloudSyncBusy(false);
    }
  }, [firebaseUser, cloudProfile]);

  const recordEmployeeScan = useCallback(
    (manualCode?: string): ScanConfirmation => {
      const matchedFromLocal = state.staffList.find((s) => s.id === state.currentUserId);
      const fallbackStaff: StaffMember =
        matchedFromLocal ??
        (cloudProfile
          ? {
              id: safeId(cloudProfile.staffId || `user-${cloudProfile.uid}`, 'user'),
              name: cloudProfile.displayName,
              username: cloudProfile.email.split('@')[0] || 'pegawai',
              niy: 'Akun Google Terverifikasi',
              role:
                cloudProfile.access === 'Admin Utama'
                  ? 'Operator Sekolah (Admin Utama)'
                  : cloudProfile.access === 'Direktur Pendidikan'
                  ? 'Direktur Pendidikan'
                  : cloudProfile.access === 'Pemantau'
                  ? 'Kepala Sekolah'
                  : 'Guru / Staf Sekolah',
              unit:
                cloudProfile.access === 'Direktur Pendidikan'
                  ? 'Yayasan'
                  : cloudProfile.access === 'Admin Utama'
                  ? 'Tata Usaha'
                  : 'Guru',
              access: cloudProfile.access,
              phone: '—',
              jamMasuk: `${state.scheduleConfig.batasTelat} WITA`,
              jamPulang:
                cloudProfile.access === 'Admin Utama'
                  ? `${state.scheduleConfig.jamPulangEnd} WITA`
                  : `${state.scheduleConfig.jamPulangStart} WITA`,
              hadirCount: 1,
              telatCount: 0,
              izinCount: 0,
              lastScan: '—',
              todayStatus: 'Belum Absen',
            }
          : state.staffList[0]);

      const activeStaff = fallbackStaff;

      const now = new Date();
      const scanTime = formatWitaTime(now);
      const dateLabel = formatIndonesianDateShort(now);
      const usedCode = manualCode?.trim() || qrSessionCode;
      const isPulang = state.kioskSession === 'pulang' || usedCode.includes('AIZ-SR');
      const sessionLabel = isPulang ? 'Absen Pulang (Sore)' : 'Absen Masuk (Pagi)';
      const status: 'Tepat Waktu' | 'Terlambat' =
        !isPulang && isPastCutoff(now, state.scheduleConfig.batasTelat)
          ? 'Terlambat'
          : 'Tepat Waktu';
      const logId = `log-${Date.now()}`;

      if (state.scheduleConfig.soundEnabled) {
        playScanChime(status);
      }

      const confirmation: ScanConfirmation = {
        staffName: activeStaff.name,
        staffInitials: getInitials(activeStaff.name),
        staffRole: activeStaff.role,
        staffUnit: activeStaff.unit,
        status,
        scanTime,
        dateLabel,
        sessionLabel,
        lokasi: 'Dewan Guru',
        sessionCode: usedCode,
      };

      setLastScanResult(confirmation);

      updateState((prev) => {
        const alreadyLoggedToday = prev.kioskLogs.some(
          (l) => l.name === activeStaff.name && l.session === (isPulang ? 'pulang' : 'masuk')
        );

        const newLog: KioskLogItem = {
          id: logId,
          staffId: activeStaff.id,
          name: activeStaff.name,
          role: activeStaff.role,
          unit: activeStaff.unit,
          time: scanTime,
          dateLabel,
          status,
          session: isPulang ? 'pulang' : 'masuk',
        };

        const existingTodayIndex = prev.personalHistory.findIndex((h) => h.date === dateLabel);
        let nextHistory = [...prev.personalHistory];
        if (existingTodayIndex >= 0) {
          nextHistory[existingTodayIndex] = {
            ...nextHistory[existingTodayIndex],
            masuk: isPulang ? nextHistory[existingTodayIndex].masuk : scanTime,
            pulang: isPulang ? scanTime : nextHistory[existingTodayIndex].pulang,
          };
        } else {
          nextHistory = [
            {
              id: `hist-${Date.now()}`,
              date: dateLabel,
              masuk: isPulang ? '07:05 WITA' : scanTime,
              pulang: isPulang ? scanTime : '—',
              lokasi: 'Dewan Guru',
              status,
            },
            ...nextHistory,
          ];
        }

        const nextStaff = prev.staffList.map((s) =>
          s.id === activeStaff.id
            ? {
                ...s,
                lastScan: scanTime,
                todayStatus: status,
              }
            : s
        );

        return {
          ...prev,
          kioskLogs: [newLog, ...prev.kioskLogs].slice(0, 100),
          personalHistory: nextHistory,
          staffList: nextStaff,
          hadirCount: alreadyLoggedToday
            ? prev.hadirCount
            : Math.min(prev.totalSchoolStaff, prev.hadirCount + 1),
        };
      });

      if (firebaseUser?.emailVerified) {
        const safeStaffId = safeId(activeStaff.id, 'staff');
        void setDoc(doc(db, 'attendance_logs', logId), {
          staffId: safeStaffId,
          name: clampStr(activeStaff.name, 140),
          role: clampStr(activeStaff.role, 100),
          unit: activeStaff.unit,
          time: clampStr(scanTime, 20),
          dateLabel: clampStr(dateLabel, 40),
          status,
          session: isPulang ? 'pulang' : 'masuk',
          lokasi: 'Dewan Guru',
          sessionCode: clampStr(usedCode, 40),
          ownerUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
        }).catch((err) =>
          handleFirestoreError(err, OperationType.CREATE, `attendance_logs/${logId}`)
        );

        const knownOwner = staffOwnerMapRef.current[safeStaffId];
        if (
          knownOwner !== undefined &&
          (cloudProfile?.access === 'Admin Utama' || knownOwner === firebaseUser.uid)
        ) {
          void updateDoc(doc(db, 'staff', safeStaffId), {
            lastScan: clampStr(scanTime, 30),
            todayStatus: status,
            updatedAt: serverTimestamp(),
          }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `staff/${safeStaffId}`));
        }
      }

      refreshQR();
      return confirmation;
    },
    [
      state.staffList,
      state.currentUserId,
      state.kioskSession,
      state.scheduleConfig.batasTelat,
      state.scheduleConfig.soundEnabled,
      state.scheduleConfig.jamPulangStart,
      state.scheduleConfig.jamPulangEnd,
      cloudProfile,
      firebaseUser,
      qrSessionCode,
      updateState,
      refreshQR,
    ]
  );

  const addLeaveRecord = useCallback(
    (
      name: string,
      type: LeaveRecord['type'],
      note: string,
      options?: { dateLabel?: string; status?: LeaveStatus; unit?: UnitKerja }
    ) => {
      const nextStatus: LeaveStatus =
        cloudProfile?.access === 'Pengguna'
          ? 'Menunggu'
          : options?.status ?? 'Disetujui';
      const dateLabel =
        options?.dateLabel?.trim() ||
        new Intl.DateTimeFormat('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(new Date());
      const leaveId = `leave-${Date.now()}`;
      const matchedStaff = stateRef.current.staffList.find((s) =>
        s.name.toLowerCase().includes(name.trim().toLowerCase())
      );
      const resolvedUnit: UnitKerja = options?.unit ?? matchedStaff?.unit ?? 'Guru';

      updateState((prev) => ({
        ...prev,
        leaveRecords: [
          {
            id: leaveId,
            name: name.trim(),
            type,
            note: note.trim(),
            dateLabel,
            status: nextStatus,
            unit: resolvedUnit,
          },
          ...prev.leaveRecords,
        ],
        staffList:
          nextStatus === 'Disetujui'
            ? prev.staffList.map((s) =>
                s.name.toLowerCase().includes(name.trim().toLowerCase())
                  ? { ...s, todayStatus: type, izinCount: s.izinCount + 1 }
                  : s
              )
            : prev.staffList,
      }));

      if (firebaseUser?.emailVerified) {
        void setDoc(doc(db, 'leave_requests', leaveId), {
          staffId: matchedStaff ? safeId(matchedStaff.id, 'staff') : '',
          name: clampStr(name, 140),
          type,
          note: clampStr(note, 400, 'Tanpa keterangan'),
          dateLabel: clampStr(dateLabel, 40),
          status: nextStatus,
          unit: resolvedUnit,
          ownerUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) =>
          handleFirestoreError(err, OperationType.CREATE, `leave_requests/${leaveId}`)
        );
      }
    },
    [updateState, firebaseUser, cloudProfile]
  );

  const updateLeaveStatus = useCallback(
    (id: string, status: LeaveStatus) => {
      const target = stateRef.current.leaveRecords.find((r) => r.id === id);
      if (!target) return;
      const wasApproved = target.status === 'Disetujui';
      const nowApproved = status === 'Disetujui';

      updateState((prev) => ({
        ...prev,
        leaveRecords: prev.leaveRecords.map((r) => (r.id === id ? { ...r, status } : r)),
        staffList:
          !wasApproved && nowApproved
            ? prev.staffList.map((s) =>
                s.name.toLowerCase().includes(target.name.trim().toLowerCase())
                  ? { ...s, todayStatus: target.type, izinCount: s.izinCount + 1 }
                  : s
              )
            : prev.staffList,
      }));

      if (
        firebaseUser?.emailVerified &&
        (cloudProfile?.access === 'Admin Utama' ||
          cloudProfile?.access === 'Direktur Pendidikan' ||
          cloudProfile?.access === 'Pemantau')
      ) {
        void updateDoc(doc(db, 'leave_requests', safeId(id, 'leave')), {
          status,
          updatedAt: serverTimestamp(),
        }).catch((err) =>
          handleFirestoreError(err, OperationType.UPDATE, `leave_requests/${id}`)
        );
      }
    },
    [updateState, firebaseUser, cloudProfile]
  );

  const updateScheduleConfig = useCallback(
    (patch: Partial<ScheduleConfig>) => {
      const prev = stateRef.current;
      const nextConfig: ScheduleConfig = { ...prev.scheduleConfig, ...patch };
      const nextState: PersistedState = {
        ...prev,
        scheduleConfig: nextConfig,
        staffList:
          patch.batasTelat || patch.jamPulangStart
            ? prev.staffList.map((s) => ({
                ...s,
                jamMasuk: `${nextConfig.batasTelat} WITA`,
                jamPulang:
                  s.unit === 'Tata Usaha'
                    ? `${nextConfig.jamPulangEnd} WITA`
                    : `${nextConfig.jamPulangStart} WITA`,
              }))
            : prev.staffList,
      };
      updateState(() => nextState);
      void syncSettingsToCloud(nextState);
    },
    [updateState, syncSettingsToCloud]
  );

  const saveStaffMember = useCallback(
    (
      data: { name: string; niy: string; role: string; unit: UnitKerja; access: AccessRole },
      editId?: string
    ) => {
      const slug = data.name
        .replace(/^(Ustadzah|Ustadz|Moh\.|Hj\.|H\.)\s+/i, '')
        .replace(/,.*$/, '')
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .slice(0, 2)
        .join('.');

      const id = editId ? safeId(editId, 'staff') : `staff-${Date.now()}`;
      const existing = editId
        ? stateRef.current.staffList.find((item) => item.id === editId)
        : undefined;

      const record: StaffMember = existing
        ? {
            ...existing,
            name: data.name,
            niy: data.niy,
            role: data.role,
            unit: data.unit,
            access: data.access,
          }
        : {
            id,
            name: data.name,
            username: slug || `pegawai.${Date.now()}`,
            niy: data.niy,
            role: data.role,
            unit: data.unit,
            access: data.access,
            phone: '0852-4000-0000',
            jamMasuk: `${stateRef.current.scheduleConfig.batasTelat} WITA`,
            jamPulang:
              data.unit === 'Tata Usaha'
                ? `${stateRef.current.scheduleConfig.jamPulangEnd} WITA`
                : `${stateRef.current.scheduleConfig.jamPulangStart} WITA`,
            hadirCount: 19,
            telatCount: 0,
            izinCount: 0,
            lastScan: '—',
            todayStatus: 'Belum Absen',
          };

      updateState((prev) => {
        if (editId) {
          return {
            ...prev,
            staffList: prev.staffList.map((item) => (item.id === editId ? record : item)),
          };
        }
        return {
          ...prev,
          staffList: [record, ...prev.staffList],
          totalSchoolStaff: prev.totalSchoolStaff + 1,
        };
      });

      if (firebaseUser?.emailVerified && cloudProfile?.access === 'Admin Utama') {
        const ownerUid = staffOwnerMapRef.current[id] ?? '';
        void setDoc(doc(db, 'staff', id), {
          id,
          name: clampStr(record.name, 140),
          username: clampStr(record.username, 80),
          niy: clampStr(record.niy, 40),
          role: clampStr(record.role, 100),
          unit: record.unit,
          access: record.access,
          jamMasuk: clampStr(record.jamMasuk, 20),
          jamPulang: clampStr(record.jamPulang, 20),
          hadirCount: Math.min(366, Math.max(0, Math.round(record.hadirCount))),
          telatCount: Math.min(366, Math.max(0, Math.round(record.telatCount))),
          izinCount: Math.min(366, Math.max(0, Math.round(record.izinCount))),
          lastScan: clampStr(record.lastScan, 30, '—'),
          todayStatus: record.todayStatus,
          ownerUid,
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.WRITE, `staff/${id}`));

        if (!editId) {
          void setDoc(doc(db, 'staff', id, 'private', 'contact'), {
            phone: clampStr(record.phone || '0852-4000-0000', 30, '—'),
            ownerUid,
            updatedAt: serverTimestamp(),
          }).catch((err) =>
            handleFirestoreError(err, OperationType.CREATE, `staff/${id}/private/contact`)
          );
        }
      }
    },
    [updateState, firebaseUser, cloudProfile]
  );

  const deleteStaffMember = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        staffList: prev.staffList.filter((item) => item.id !== id),
        totalSchoolStaff: Math.max(1, prev.totalSchoolStaff - 1),
      }));

      if (firebaseUser?.emailVerified && cloudProfile?.access === 'Admin Utama') {
        const sid = safeId(id, 'staff');
        void deleteDoc(doc(db, 'staff', sid, 'private', 'contact')).catch(() => {
          // Ignore missing contact subdoc during delete
        });
        void deleteDoc(doc(db, 'staff', sid)).catch((err) =>
          handleFirestoreError(err, OperationType.DELETE, `staff/${sid}`)
        );
      }
    },
    [updateState, firebaseUser, cloudProfile]
  );

  const setPrimaryAdmin = useCallback(
    (name: string) => {
      const next = { ...stateRef.current, primaryAdminName: name };
      updateState(() => next);
      void syncSettingsToCloud(next);
    },
    [updateState, syncSettingsToCloud]
  );

  const updateRolePermission = useCallback(
    (key: keyof RolePermissions, value: boolean) => {
      const prev = stateRef.current;
      const next: PersistedState = {
        ...prev,
        rolePermissions: {
          ...prev.rolePermissions,
          [key]: value,
        },
      };
      updateState(() => next);
      void syncSettingsToCloud(next);
    },
    [updateState, syncSettingsToCloud]
  );

  const localUser = state.staffList.find((s) => s.id === state.currentUserId) ?? null;
  const currentUser: StaffMember | null = cloudProfile
    ? localUser &&
      (localUser.id === cloudProfile.staffId ||
        localUser.name.toLowerCase() === cloudProfile.displayName.toLowerCase())
      ? { ...localUser, access: cloudProfile.access }
      : {
          id: cloudProfile.staffId || `user-${cloudProfile.uid}`,
          name: cloudProfile.displayName,
          username: cloudProfile.email.split('@')[0] || 'pegawai',
          niy: cloudProfile.email,
          role:
            cloudProfile.access === 'Admin Utama'
              ? 'Operator Sekolah (Admin Utama)'
              : cloudProfile.access === 'Direktur Pendidikan'
              ? 'Direktur Pendidikan'
              : cloudProfile.access === 'Pemantau'
              ? 'Kepala Sekolah'
              : 'Guru / Staf Sekolah',
          unit:
            cloudProfile.access === 'Direktur Pendidikan'
              ? 'Yayasan'
              : cloudProfile.access === 'Admin Utama'
              ? 'Tata Usaha'
              : 'Guru',
          access: cloudProfile.access,
          phone: '—',
          jamMasuk: `${state.scheduleConfig.batasTelat} WITA`,
          jamPulang:
            cloudProfile.access === 'Admin Utama'
              ? `${state.scheduleConfig.jamPulangEnd} WITA`
              : `${state.scheduleConfig.jamPulangStart} WITA`,
          hadirCount: state.personalHistory.length,
          telatCount: state.personalHistory.filter((h) => h.status === 'Terlambat').length,
          izinCount: state.leaveRecords.filter(
            (l) => l.name.toLowerCase() === cloudProfile.displayName.toLowerCase()
          ).length,
          lastScan: state.kioskLogs[0]?.time ?? '—',
          todayStatus: 'Belum Absen',
        }
    : localUser;

  const validateAndRecordScan = useCallback(
    (scannedCode: string) => {
      const normalized = scannedCode.trim().toUpperCase();
      if (!normalized) {
        return {
          ok: false,
          error: 'Kode QR kosong. Pindai kode QR aktif di layar Kiosk Dewan Guru.',
        };
      }

      if (isCloudConnected && cloudActiveQr) {
        const expectedCloud = cloudActiveQr.sessionCode.trim().toUpperCase();
        if (normalized !== expectedCloud) {
          return {
            ok: false,
            error:
              'Kode QR tidak cocok dengan layar Kiosk aktif. Pastikan Anda memindai kode QR terbaru di Dewan Guru.',
          };
        }
        if (cloudActiveQr.expiresAtMs > 0 && Date.now() > cloudActiveQr.expiresAtMs + 15_000) {
          return {
            ok: false,
            error:
              'Kode QR Kiosk sudah kedaluwarsa. Tunggu pembaruan otomatis di layar Kiosk lalu pindai ulang.',
          };
        }
        const confirmation = recordEmployeeScan(normalized);
        return { ok: true, confirmation };
      }

      const expectedLocal = qrSessionCode.trim().toUpperCase();
      if (normalized !== expectedLocal) {
        return {
          ok: false,
          error:
            'Kode QR tidak valid atau sudah kedaluwarsa. Pastikan Anda memindai kode QR terbaru di layar Kiosk Dewan Guru.',
        };
      }
      const confirmation = recordEmployeeScan(normalized);
      return { ok: true, confirmation };
    },
    [isCloudConnected, cloudActiveQr, qrSessionCode, recordEmployeeScan]
  );

  return (
    <AttendanceContext.Provider
      value={{
        staffList: state.staffList,
        kioskLogs: state.kioskLogs,
        personalHistory: state.personalHistory,
        leaveRecords: state.leaveRecords,
        hadirCount: state.hadirCount,
        totalSchoolStaff: state.totalSchoolStaff,
        kioskSession: state.kioskSession,
        kioskTheme: state.kioskTheme,
        qrSeed,
        qrCountdown,
        qrSessionCode,
        primaryAdminName: state.primaryAdminName,
        rolePermissions: state.rolePermissions,
        scheduleConfig: state.scheduleConfig,
        currentUser,
        lastScanResult,
        authReady,
        firebaseUser,
        authEmail: cloudProfile?.email ?? null,
        isGoogleAuth: Boolean(firebaseUser?.emailVerified && cloudProfile),
        isCloudConnected,
        cloudSyncBusy,
        cloudUsers,
        cloudProfile,
        needsProfileCompletion: Boolean(
          firebaseUser?.emailVerified &&
            cloudProfile &&
            cloudProfile.access !== 'Admin Utama' &&
            cloudProfile.profileStatus !== 'approved'
        ),
        cloudActiveQrCode: cloudActiveQr?.sessionCode ?? null,
        qrRotationSeconds: QR_ROTATION_SECONDS,
        setKioskSession,
        setKioskTheme,
        refreshQR,
        publishKioskQr,
        simulateKioskScan,
        loginEmployee,
        loginWithGoogle,
        logoutEmployee,
        submitProfileOnboarding,
        approveCloudUser,
        rejectCloudUser,
        seedCloudDemoData,
        updateCloudUserRole,
        recordEmployeeScan,
        validateAndRecordScan,
        addLeaveRecord,
        updateLeaveStatus,
        updateScheduleConfig,
        saveStaffMember,
        deleteStaffMember,
        setPrimaryAdmin,
        updateRolePermission,
      }}
    >
      {children}
    </AttendanceContext.Provider>
  );
}

export function useAttendance() {
  const ctx = useContext(AttendanceContext);
  if (!ctx) throw new Error('useAttendance must be used within AttendanceProvider');
  return ctx;
}
