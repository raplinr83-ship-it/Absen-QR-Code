import { AnimatePresence, motion } from 'framer-motion';
import { FormEvent, useState } from 'react';
import {
  modalBackdropVariants,
  modalDialogVariants,
  panelCollapseVariants,
  SMOOTH_SPRING,
} from '../components/motion';
import { ParallaxLayer } from '../components/ParallaxLayer';
import { SchoolLogo } from '../components/SchoolLogo';
import { ScrollReveal } from '../components/ScrollReveal';
import { getInitials, useAttendance } from '../context/AttendanceContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import { AccessRole, StaffMember, UnitKerja } from '../types';
import { playScanChime } from '../utils/audioChime';

interface KelolaGuruScreenProps {
  onBackToRecap: () => void;
  onOpenCetakKartu: () => void;
}

const DEFAULT_PLACEHOLDER_ADMIN = 'Zulkifli Huntua';

export function KelolaGuruScreen({ onBackToRecap, onOpenCetakKartu }: KelolaGuruScreenProps) {
  const {
    staffList,
    primaryAdminName,
    rolePermissions,
    scheduleConfig,
    currentUser,
    authEmail,
    isGoogleAuth,
    isCloudConnected,
    cloudSyncBusy,
    cloudUsers,
    saveStaffMember,
    deleteStaffMember,
    setPrimaryAdmin,
    updateRolePermission,
    updateScheduleConfig,
    seedCloudDemoData,
    updateCloudUserRole,
    approveCloudUser,
    rejectCloudUser,
  } = useAttendance();

  const [formOpen, setFormOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [inputName, setInputName] = useState('');
  const [inputNiy, setInputNiy] = useState('');
  const [inputRole, setInputRole] = useState('');
  const [inputUnit, setInputUnit] = useState<UnitKerja>('Guru');
  const [inputAccess, setInputAccess] = useState<AccessRole>('Pengguna');

  const [searchQuery, setSearchQuery] = useState('');
  const [activeUnit, setActiveUnit] = useState<'semua' | UnitKerja>('semua');
  const [pendingDelete, setPendingDelete] = useState<StaffMember | null>(null);
  const [adminSavedMsg, setAdminSavedMsg] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const [roleDrafts, setRoleDrafts] = useState<
    Record<string, { access: AccessRole; staffId: string }>
  >({});
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [userRoleNotice, setUserRoleNotice] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const [approvalDrafts, setApprovalDrafts] = useState<
    Record<string, { access: AccessRole; staffId: string }>
  >({});
  const [approvalBusyUid, setApprovalBusyUid] = useState<string | null>(null);
  const [rejectingUid, setRejectingUid] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [approvalNotice, setApprovalNotice] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  const openAddForm = () => {
    setEditId(null);
    setInputName('');
    setInputNiy('');
    setInputRole('');
    setInputUnit('Guru');
    setInputAccess('Pengguna');
    setFormOpen(true);
  };

  const openEditForm = (item: StaffMember) => {
    setEditId(item.id);
    setInputName(item.name);
    setInputNiy(item.niy);
    setInputRole(item.role);
    setInputUnit(item.unit);
    setInputAccess(item.access);
    setFormOpen(true);
  };

  const handleSaveStaff = (e: FormEvent) => {
    e.preventDefault();
    if (!inputName.trim() || !inputNiy.trim() || !inputRole.trim()) return;
    saveStaffMember(
      {
        name: inputName.trim(),
        niy: inputNiy.trim(),
        role: inputRole.trim(),
        unit: inputUnit,
        access: inputAccess,
      },
      editId ?? undefined
    );
    setFormOpen(false);
    setEditId(null);
  };

  const handleConfirmDelete = () => {
    if (pendingDelete) {
      deleteStaffMember(pendingDelete.id);
      setPendingDelete(null);
    }
  };

  const handleAdminChange = (name: string) => {
    setPrimaryAdmin(name);
    setAdminSavedMsg(true);
    setTimeout(() => setAdminSavedMsg(false), 3000);
  };

  const handleCloudSync = async () => {
    setSyncNotice(null);
    const res = await seedCloudDemoData();
    setSyncNotice(res);
  };

  const handleSaveCloudUser = async (uid: string, fallbackAccess: AccessRole, fallbackStaffId: string) => {
    const draft = roleDrafts[uid] ?? { access: fallbackAccess, staffId: fallbackStaffId };
    setSavingUid(uid);
    setUserRoleNotice(null);
    const res = await updateCloudUserRole(uid, draft.access, draft.staffId || undefined);
    setUserRoleNotice(res);
    setSavingUid(null);
  };

  const pendingCloudUsers = cloudUsers.filter((u) => u.profileStatus === 'pending');

  const handleApproveUser = async (
    uid: string,
    defaultAccess: AccessRole,
    defaultStaffId: string
  ) => {
    const draft = approvalDrafts[uid] ?? { access: defaultAccess, staffId: defaultStaffId };
    setApprovalBusyUid(uid);
    setApprovalNotice(null);
    const res = await approveCloudUser(uid, draft.access, draft.staffId);
    setApprovalNotice(res);
    setApprovalBusyUid(null);
  };

  const handleRejectUser = async (uid: string) => {
    setApprovalBusyUid(uid);
    setApprovalNotice(null);
    const res = await rejectCloudUser(uid, rejectNote);
    setApprovalNotice(res);
    if (res.ok) {
      setRejectingUid(null);
      setRejectNote('');
    }
    setApprovalBusyUid(null);
  };

  const filteredStaff = staffList.filter((item) => {
    const matchUnit = activeUnit === 'semua' || item.unit === activeUnit;
    const q = searchQuery.toLowerCase();
    const matchQ =
      item.name.toLowerCase().includes(q) ||
      item.niy.toLowerCase().includes(q) ||
      item.role.toLowerCase().includes(q);
    return matchUnit && matchQ;
  });

  const adminOptions: Array<{
    name: string;
    role: string;
    initials: string;
    label: string;
    email?: string;
  }> = [];
  const seenNames = new Set<string>();
  const addAdminOption = (opt: {
    name: string;
    role: string;
    label: string;
    email?: string;
  }) => {
    const trimmed = opt.name.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seenNames.has(key)) return;
    seenNames.add(key);
    adminOptions.push({
      name: trimmed,
      role: opt.role,
      initials: getInitials(trimmed),
      label: opt.label,
      email: opt.email,
    });
  };

  if (isGoogleAuth && currentUser?.access === 'Admin Utama') {
    addAdminOption({
      name: currentUser.name,
      role: authEmail ? `Admin Utama • ${authEmail}` : 'Admin Utama Sekolah',
      label: authEmail ? `${currentUser.name} — ${authEmail}` : `${currentUser.name} — Admin Utama`,
      email: authEmail ?? undefined,
    });
  }

  cloudUsers
    .filter((u) => u.access === 'Admin Utama')
    .forEach((u) => {
      const display = u.displayName?.trim() || u.email.split('@')[0];
      addAdminOption({
        name: display,
        role: `Admin Utama • ${u.email}`,
        label: `${display} — ${u.email}`,
        email: u.email,
      });
    });

  staffList.forEach((st) => {
    addAdminOption({
      name: st.name,
      role: `${st.role} (${st.unit})`,
      label: `${st.name} — ${st.role}`,
    });
  });

  if (
    primaryAdminName &&
    primaryAdminName !== 'Admin Utama' &&
    !seenNames.has(primaryAdminName.trim().toLowerCase())
  ) {
    addAdminOption({
      name: primaryAdminName,
      role: 'Operator Sekolah',
      label: `${primaryAdminName} — Operator Sekolah`,
    });
  }

  const preferSignedInAdmin =
    isGoogleAuth &&
    currentUser?.access === 'Admin Utama' &&
    (!primaryAdminName ||
      primaryAdminName === 'Admin Utama' ||
      primaryAdminName === DEFAULT_PLACEHOLDER_ADMIN);

  const effectiveAdminName = preferSignedInAdmin
    ? currentUser.name
    : primaryAdminName || currentUser?.name || 'Admin Utama';

  const selectedAdmin = adminOptions.find(
    (c) => c.name.toLowerCase() === effectiveAdminName.trim().toLowerCase()
  ) ?? {
    name: effectiveAdminName,
    role: authEmail && currentUser?.access === 'Admin Utama' ? `Admin Utama • ${authEmail}` : 'Operator Sekolah',
    initials: getInitials(effectiveAdminName),
    label: effectiveAdminName,
    email: authEmail ?? undefined,
  };

  const needsSaveOwnAccount =
    isGoogleAuth &&
    currentUser?.access === 'Admin Utama' &&
    primaryAdminName.trim().toLowerCase() !== currentUser.name.trim().toLowerCase();

  return (
    <div className="min-h-[calc(100vh-52px)] flex flex-col max-w-[1360px] mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg gap-gutter-lg">
      {/* Header Halaman */}
      <header className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl px-gutter-lg py-gutter-md flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="w-12 h-12 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-xs flex items-center justify-center shrink-0">
            <SchoolLogo />
          </div>
          <div className="flex flex-col">
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Kelola Data Guru &amp; Pengaturan Admin
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-balance">
              SDIT Al Izzah Pohuwato • Manajemen Pegawai &amp; Hak Akses Operator Sekolah
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onBackToRecap}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span>Kembali ke Rekap</span>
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

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={openAddForm}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded-md bg-light-primary text-light-on-primary font-body text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              person_add
            </span>
            <span>Tambah Guru / Staf TU</span>
          </motion.button>
        </div>
      </header>

      {/* Panel Form Input / Edit Data Guru & TU */}
      <AnimatePresence initial={false}>
        {formOpen && (
          <motion.section
            key="staff-form-panel"
            variants={panelCollapseVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="overflow-hidden"
          >
            <div className="bg-light-surface-container-lowest border border-light-primary rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  {editId ? 'Edit Data Guru / Staf TU' : 'Tambah Data Guru / Staf TU'}
                </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Tutup form"
              className="text-light-on-surface-variant hover:text-light-on-surface"
            >
              <span className="material-symbols-outlined text-headline-sm">close</span>
            </button>
          </div>

          <form onSubmit={handleSaveStaff} className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="input-name"
                className="font-body text-label-sm text-light-on-surface-variant"
              >
                Nama Lengkap &amp; Gelar
              </label>
              <input
                id="input-name"
                type="text"
                required
                value={inputName}
                onChange={(e) => setInputName(e.target.value)}
                placeholder="Contoh: Ustadzah Dewi Kartika, S.Pd"
                className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="input-niy"
                className="font-body text-label-sm text-light-on-surface-variant"
              >
                NIY / NIP
              </label>
              <input
                id="input-niy"
                type="text"
                required
                value={inputNiy}
                onChange={(e) => setInputNiy(e.target.value)}
                placeholder="19920518 201809 2 008"
                className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="input-role"
                className="font-body text-label-sm text-light-on-surface-variant"
              >
                Jabatan
              </label>
              <input
                id="input-role"
                type="text"
                required
                value={inputRole}
                onChange={(e) => setInputRole(e.target.value)}
                placeholder="Guru Kelas III B"
                className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="input-unit"
                className="font-body text-label-sm text-light-on-surface-variant"
              >
                Unit Kerja
              </label>
              <select
                id="input-unit"
                value={inputUnit}
                onChange={(e) => setInputUnit(e.target.value as UnitKerja)}
                className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
              >
                <option value="Guru">Guru</option>
                <option value="Tata Usaha">Tata Usaha</option>
                <option value="Yayasan">Yayasan</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="input-access"
                className="font-body text-label-sm text-light-on-surface-variant"
              >
                Peran di Aplikasi
              </label>
              <select
                id="input-access"
                value={inputAccess}
                onChange={(e) => {
                  const nextAccess = e.target.value as AccessRole;
                  setInputAccess(nextAccess);
                  if (nextAccess === 'Direktur Pendidikan') {
                    setInputUnit('Yayasan');
                  }
                }}
                className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
              >
                <option value="Pengguna">Guru / Staf (Scan QR)</option>
                <option value="Pemantau">Kepala Sekolah (Pemantau)</option>
                <option value="Direktur Pendidikan">Direktur Pendidikan</option>
                <option value="Admin Utama">Operator Sekolah (Admin Utama)</option>
              </select>
            </div>

            <div className="flex items-end gap-gutter-sm">
              <button
                type="submit"
                className="flex-1 min-h-[44px] px-gutter-lg rounded-md bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
              >
                Simpan Data
              </button>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-label-lg text-light-on-surface hover:bg-light-surface-container"
              >
                Batal
              </button>
            </div>
          </form>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Panel Pengajuan Akun Menunggu Persetujuan Admin */}
      {isCloudConnected && currentUser?.access === 'Admin Utama' && (pendingCloudUsers.length > 0 || approvalNotice) && (
        <ScrollReveal>
          <section className="bg-light-surface-container-lowest text-light-on-surface rounded-xl border border-gold-accent p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-sm text-light-on-surface flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-title-md text-warning" aria-hidden="true">
                    pending_actions
                  </span>
                  <span>Pengajuan Akun Baru Menunggu Persetujuan</span>
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Tinjau data guru/staf yang baru melengkapi profil saat login Google pertama kali, lalu setujui untuk mengaktifkan akun presensi mereka.
                </p>
              </div>
              <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-mono text-mono-sm shrink-0">
                {pendingCloudUsers.length} Menunggu
              </span>
            </header>

            {approvalNotice && (
              <p
                role="status"
                className={`px-gutter-sm py-gutter-xs rounded-md font-body text-label-sm ${
                  approvalNotice.ok
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-light-error-container text-light-on-error-container'
                }`}
              >
                {approvalNotice.message}
              </p>
            )}

            <div className="flex flex-col gap-gutter-sm">
              {pendingCloudUsers.map((u) => {
                const defaultAccess: AccessRole = u.requestedRoleAccess ?? 'Pengguna';
                const draft = approvalDrafts[u.uid] ?? {
                  access: defaultAccess,
                  staffId: u.staffId || '__create__',
                };
                const isRejecting = rejectingUid === u.uid;
                const busy = approvalBusyUid === u.uid;

                return (
                  <div
                    key={u.uid}
                    className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-gutter-sm"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md">
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-gutter-xs">
                          <span className="font-headline text-title-md text-light-on-surface">
                            {u.requestedName || u.displayName}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-light-surface-container border border-light-outline-variant font-body text-label-sm text-light-on-surface-variant">
                            {u.requestedUnit || 'Guru'}
                          </span>
                        </div>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          {u.email} • NIY/NIP: {u.requestedNiy || '—'}
                        </span>
                        <span className="font-body text-label-sm text-light-on-surface-variant">
                          Jabatan: <strong className="text-light-on-surface">{u.requestedRole || '—'}</strong> • Usulan peran:{' '}
                          <strong className="text-light-on-surface">
                            {u.requestedRoleAccess === 'Pemantau'
                              ? 'Kepala Sekolah'
                              : u.requestedRoleAccess === 'Direktur Pendidikan'
                              ? 'Direktur Pendidikan'
                              : 'Guru / Staf'}
                          </strong>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
                        <select
                          aria-label={`Peran disetujui untuk ${u.email}`}
                          value={draft.access}
                          onChange={(e) =>
                            setApprovalDrafts((prev) => ({
                              ...prev,
                              [u.uid]: {
                                ...draft,
                                access: e.target.value as AccessRole,
                              },
                            }))
                          }
                          className="min-h-[40px] px-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-label-sm text-light-on-surface"
                        >
                          <option value="Pengguna">Guru / Staf</option>
                          <option value="Pemantau">Kepala Sekolah</option>
                          <option value="Direktur Pendidikan">Direktur Pendidikan</option>
                          <option value="Admin Utama">Admin Utama</option>
                        </select>

                        <select
                          aria-label={`Tautan pegawai untuk ${u.email}`}
                          value={draft.staffId}
                          onChange={(e) =>
                            setApprovalDrafts((prev) => ({
                              ...prev,
                              [u.uid]: {
                                ...draft,
                                staffId: e.target.value,
                              },
                            }))
                          }
                          className="min-h-[40px] max-w-[220px] px-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-label-sm text-light-on-surface"
                        >
                          <option value="__create__">+ Buat Data Pegawai Baru</option>
                          {staffList.map((st) => (
                            <option key={st.id} value={st.id}>
                              Tautkan: {st.name}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleApproveUser(u.uid, defaultAccess, u.staffId || '__create__')}
                          className="min-h-[40px] px-gutter-md rounded-md bg-light-primary text-light-on-primary font-body text-label-sm hover:bg-light-primary-container transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          {busy && !isRejecting ? 'Menyetujui...' : 'Setujui'}
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setRejectingUid(isRejecting ? null : u.uid);
                            setRejectNote('');
                          }}
                          className="min-h-[40px] px-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-error font-body text-label-sm hover:bg-light-error-container/50 transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          {isRejecting ? 'Batal' : 'Tolak'}
                        </button>
                      </div>
                    </div>

                    {isRejecting && (
                      <div className="flex flex-col sm:flex-row gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant">
                        <input
                          type="text"
                          maxLength={200}
                          value={rejectNote}
                          onChange={(e) => setRejectNote(e.target.value)}
                          placeholder="Alasan / catatan perbaikan untuk guru (mis. NIY belum lengkap)..."
                          className="flex-1 min-h-[38px] px-gutter-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRejectUser(u.uid)}
                          className="min-h-[38px] px-gutter-md rounded-md bg-light-error text-white font-body text-label-sm hover:opacity-90 transition-opacity whitespace-nowrap"
                        >
                          Kirim Pengembalian
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </ScrollReveal>
      )}

      {/* Konten Utama: 8/12 Tabel Data Guru & TU + 4/12 Pengaturan Admin */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start flex-1">
        {/* Kolom Kiri: Daftar & CRUD Data Guru & Tata Usaha */}
        <section className="lg:col-span-8">
          <ScrollReveal>
            <article className="bg-light-surface-container-lowest text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Daftar Guru &amp; Staf Tata Usaha
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Menampilkan {filteredStaff.length} dari {staffList.length} pegawai terdaftar di
                  SDIT Al Izzah Pohuwato.
                </p>
              </div>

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
                  aria-label="Filter unit"
                >
                  {(['semua', 'Guru', 'Tata Usaha', 'Yayasan'] as const).map((unit) => {
                    const active = activeUnit === unit;
                    return (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => setActiveUnit(unit)}
                        className={`relative px-gutter-sm py-gutter-xs rounded-md font-body text-label-sm whitespace-nowrap shrink-0 transition-colors duration-state-change ${
                          active
                            ? 'text-light-on-surface'
                            : 'text-light-on-surface-variant hover:text-light-on-surface'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="admin-kelola-unit-pill"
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
                        Nama &amp; NIY
                      </span>
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm whitespace-nowrap">
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Jabatan &amp; Unit
                      </span>
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm whitespace-nowrap">
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Peran Akses
                      </span>
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-md py-gutter-sm text-right whitespace-nowrap"
                    >
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Aksi
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {filteredStaff.map((item) => {
                    let accessBadge = 'bg-light-surface-container text-light-on-surface';
                    if (item.access === 'Admin Utama') {
                      accessBadge = 'bg-success-container text-on-success-container';
                    } else if (item.access === 'Direktur Pendidikan') {
                      accessBadge = 'bg-gold-accent/20 text-light-on-surface border border-gold-accent/50';
                    } else if (item.access === 'Pemantau') {
                      accessBadge = 'bg-warning-container text-on-warning-container';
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
                            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                              {item.niy}
                            </span>
                          </div>
                        </td>
                        <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-body text-body-md text-light-on-surface">
                              {item.role}
                            </span>
                            <span className="font-body text-label-sm text-light-on-surface-variant">
                              {item.unit}
                            </span>
                          </div>
                        </td>
                        <td className="px-gutter-md py-gutter-sm whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-body text-label-sm ${accessBadge}`}
                          >
                            {item.access}
                          </span>
                        </td>
                        <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-gutter-xs">
                            <button
                              type="button"
                              onClick={() => openEditForm(item)}
                              aria-label={`Edit ${item.name}`}
                              title="Edit data"
                              className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
                            >
                              <span className="material-symbols-outlined text-title-md">edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(item)}
                              aria-label={`Hapus ${item.name}`}
                              title="Hapus data"
                              className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-error hover:bg-light-error-container transition-colors duration-state-change"
                            >
                              <span className="material-symbols-outlined text-title-md">
                                delete
                              </span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </article>
          </ScrollReveal>

          {/* Panel Akun Google Terdaftar (Admin Utama & Cloud Aktif) */}
          {isCloudConnected && currentUser?.access === 'Admin Utama' && (
            <ScrollReveal delay={0.08}>
              <article className="mt-gutter-lg bg-light-surface-container-lowest text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-headline-sm text-light-on-surface">
                    Akun Google Terdaftar
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Atur peran akses (Guru, Kepala Sekolah, Direktur Pendidikan, atau Admin Utama) serta tautkan akun Google ke data pegawai.
                  </p>
                </div>
                <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container border border-light-outline-variant font-mono text-mono-sm text-light-on-surface-variant shrink-0">
                  {cloudUsers.length} Akun
                </span>
              </header>

              {userRoleNotice && (
                <p
                  role="status"
                  className={`px-gutter-sm py-gutter-xs rounded-md font-body text-label-sm ${
                    userRoleNotice.ok
                      ? 'bg-success-container text-on-success-container'
                      : 'bg-light-error-container text-light-on-error-container'
                  }`}
                >
                  {userRoleNotice.message}
                </p>
              )}

              {cloudUsers.length === 0 ? (
                <p className="font-body text-body-md text-light-on-surface-variant py-gutter-md text-center">
                  Belum ada akun Google lain yang masuk ke aplikasi ini.
                </p>
              ) : (
                <div className="w-full overflow-x-auto rounded-lg border border-light-outline-variant">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                      <tr>
                        <th scope="col" className="px-gutter-md py-gutter-sm">
                          <span className="font-body text-label-sm text-light-on-surface-variant">
                            Akun Google
                          </span>
                        </th>
                        <th scope="col" className="px-gutter-md py-gutter-sm">
                          <span className="font-body text-label-sm text-light-on-surface-variant">
                            Peran Akses
                          </span>
                        </th>
                        <th scope="col" className="px-gutter-md py-gutter-sm">
                          <span className="font-body text-label-sm text-light-on-surface-variant">
                            Tautan Data Pegawai
                          </span>
                        </th>
                        <th scope="col" className="px-gutter-md py-gutter-sm text-right">
                          <span className="font-body text-label-sm text-light-on-surface-variant">
                            Simpan
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant">
                      {cloudUsers.map((u) => {
                        const isProtected =
                          u.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
                        const currentDraft = roleDrafts[u.uid] ?? {
                          access: u.access,
                          staffId: u.staffId ?? '',
                        };
                        const isDirty =
                          currentDraft.access !== u.access ||
                          currentDraft.staffId !== (u.staffId ?? '');

                        return (
                          <tr
                            key={u.uid}
                            className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                          >
                            <td className="px-gutter-md py-gutter-sm">
                              <div className="flex flex-col">
                                <span className="font-body text-title-md text-light-on-surface">
                                  {u.displayName || 'Tanpa Nama'}
                                </span>
                                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                                  {u.email}
                                </span>
                                {isProtected && (
                                  <span className="mt-1 inline-flex self-start items-center px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-body text-label-sm">
                                    Admin Utama Permanen
                                  </span>
                                )}
                                {!isProtected && (
                                  <span
                                    className={`mt-1 inline-flex self-start items-center px-2 py-0.5 rounded-full font-body text-label-sm ${
                                      u.profileStatus === 'approved'
                                        ? 'bg-success-container text-on-success-container'
                                        : u.profileStatus === 'pending'
                                        ? 'bg-warning-container text-on-warning-container'
                                        : u.profileStatus === 'rejected'
                                        ? 'bg-light-error-container text-light-on-error-container'
                                        : 'bg-light-surface-container text-light-on-surface-variant'
                                    }`}
                                  >
                                    {u.profileStatus === 'approved'
                                      ? 'Disetujui'
                                      : u.profileStatus === 'pending'
                                      ? 'Menunggu Persetujuan'
                                      : u.profileStatus === 'rejected'
                                      ? 'Perlu Perbaikan'
                                      : 'Belum Lengkapi Profil'}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-gutter-md py-gutter-sm">
                              <select
                                aria-label={`Peran untuk ${u.email}`}
                                disabled={isProtected}
                                value={currentDraft.access}
                                onChange={(e) =>
                                  setRoleDrafts((prev) => ({
                                    ...prev,
                                    [u.uid]: {
                                      ...currentDraft,
                                      access: e.target.value as AccessRole,
                                    },
                                  }))
                                }
                                className="min-h-[40px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface disabled:opacity-60"
                              >
                                <option value="Pengguna">Guru / Staf (Pengguna)</option>
                                <option value="Pemantau">Kepala Sekolah (Pemantau)</option>
                                <option value="Direktur Pendidikan">Direktur Pendidikan</option>
                                <option value="Admin Utama">Admin Utama</option>
                              </select>
                            </td>
                            <td className="px-gutter-md py-gutter-sm">
                              <select
                                aria-label={`Tautan pegawai untuk ${u.email}`}
                                value={currentDraft.staffId}
                                onChange={(e) =>
                                  setRoleDrafts((prev) => ({
                                    ...prev,
                                    [u.uid]: {
                                      ...currentDraft,
                                      staffId: e.target.value,
                                    },
                                  }))
                                }
                                className="min-h-[40px] max-w-[220px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
                              >
                                <option value="">— Belum ditautkan —</option>
                                {staffList.map((st) => (
                                  <option key={st.id} value={st.id}>
                                    {st.name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-gutter-md py-gutter-sm text-right">
                              <button
                                type="button"
                                disabled={!isDirty || savingUid === u.uid}
                                onClick={() =>
                                  void handleSaveCloudUser(u.uid, u.access, u.staffId ?? '')
                                }
                                className="min-h-[40px] px-gutter-md rounded-md bg-light-primary text-light-on-primary font-body text-label-sm hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                              >
                                {savingUid === u.uid ? 'Menyimpan...' : 'Simpan'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              </article>
            </ScrollReveal>
          )}
        </section>

        {/* Kolom Kanan: Pengaturan Admin Aplikasi (Operator Sekolah) */}
        <aside className="lg:col-span-4">
          <ParallaxLayer offset={22} className="flex flex-col gap-gutter-lg">
          {/* Penunjukan Admin Utama */}
          <ScrollReveal delay={0.06}>
            <article className="hover-card bg-light-surface-container-lowest text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Admin Utama Aplikasi
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Penanggung jawab penuh pengelolaan data guru, kiosk QR, dan laporan.
                </p>
              </div>
              <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container shrink-0">
                <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
                  admin_panel_settings
                </span>
                <span className="font-body text-label-sm">Operator</span>
              </span>
            </div>

            <div className="p-gutter-md rounded-lg bg-light-surface-container-low border border-light-outline-variant flex items-center gap-gutter-md">
              <div className="w-11 h-11 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <span className="font-headline text-label-lg">
                  {selectedAdmin?.initials ?? getInitials(primaryAdminName)}
                </span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-body text-title-md text-light-on-surface">
                  {selectedAdmin.name}
                </span>
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  {selectedAdmin.role}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="select-admin"
                className="font-body text-label-sm text-light-on-surface-variant"
              >
                Pilih Pejabat Admin Utama
              </label>
                <select
                id="select-admin"
                value={selectedAdmin.name}
                onChange={(e) => handleAdminChange(e.target.value)}
                className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
              >
                {adminOptions.map((candidate) => (
                  <option key={candidate.name} value={candidate.name}>
                    {candidate.label}
                  </option>
                ))}
              </select>
            </div>

            {needsSaveOwnAccount && currentUser && (
              <button
                type="button"
                onClick={() => handleAdminChange(currentUser.name)}
                className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-[40px] rounded-md bg-light-surface-container-low border border-light-primary text-light-primary font-body text-label-sm hover:bg-light-surface-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  person_check
                </span>
                <span>Simpan Akun Saya sebagai Admin Utama</span>
              </button>
            )}

            {adminSavedMsg && (
              <p className="font-body text-label-sm text-success">
                Hak akses Admin Utama berhasil diperbarui.
              </p>
            )}

            {isCloudConnected && currentUser?.access === 'Admin Utama' && (
              <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-xs">
                <button
                  type="button"
                  onClick={handleCloudSync}
                  disabled={cloudSyncBusy}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-md bg-light-primary text-light-on-primary font-body text-label-lg transition-colors duration-state-change hover:bg-light-primary-container disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    cloud_upload
                  </span>
                  <span>
                    {cloudSyncBusy ? 'Menyinkronkan...' : 'Sinkronkan Data ke Cloud'}
                  </span>
                </button>
                {syncNotice && (
                  <p
                    role="status"
                    className={`font-body text-label-sm ${
                      syncNotice.ok ? 'text-success' : 'text-light-error'
                    }`}
                  >
                    {syncNotice.message}
                  </p>
                )}
              </div>
            )}
            </article>
          </ScrollReveal>

          {/* Pengaturan Hak Akses Peran */}
          <ScrollReveal delay={0.12}>
            <article className="hover-card bg-light-surface-container-lowest text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Izin Akses Peran
            </h2>

            <div className="flex flex-col divide-y divide-light-outline-variant">
              <label className="py-gutter-sm flex items-center justify-between gap-gutter-sm cursor-pointer">
                <div className="flex flex-col">
                  <span className="font-body text-label-lg text-light-on-surface">
                    Operator Sekolah
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Input, edit, hapus guru &amp; atur QR
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={rolePermissions.operator}
                  disabled
                  className="w-5 h-5 rounded text-light-primary border-light-outline-variant focus:ring-light-primary accent-light-primary"
                />
              </label>

              <label className="py-gutter-sm flex items-center justify-between gap-gutter-sm cursor-pointer">
                <div className="flex flex-col">
                  <span className="font-body text-label-lg text-light-on-surface">
                    Kepala Sekolah
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Pantau rekap &amp; setujui izin dinas
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={rolePermissions.kepalaSekolah}
                  onChange={(e) => updateRolePermission('kepalaSekolah', e.target.checked)}
                  className="w-5 h-5 rounded text-light-primary border-light-outline-variant focus:ring-light-primary accent-light-primary"
                />
              </label>

              <label className="py-gutter-sm flex items-center justify-between gap-gutter-sm cursor-pointer">
                <div className="flex flex-col">
                  <span className="font-body text-label-lg text-light-on-surface">
                    Staf Tata Usaha
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Catat izin &amp; kelola layar kiosk
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={rolePermissions.tataUsaha}
                  onChange={(e) => updateRolePermission('tataUsaha', e.target.checked)}
                  className="w-5 h-5 rounded text-light-primary border-light-outline-variant focus:ring-light-primary accent-light-primary"
                />
              </label>

              <label className="py-gutter-sm flex items-center justify-between gap-gutter-sm cursor-pointer">
                <div className="flex flex-col">
                  <span className="font-body text-label-lg text-light-on-surface">
                    Guru &amp; Wali Kelas
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Scan QR &amp; lihat riwayat pribadi
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={rolePermissions.guru}
                  onChange={(e) => updateRolePermission('guru', e.target.checked)}
                  className="w-5 h-5 rounded text-light-primary border-light-outline-variant focus:ring-light-primary accent-light-primary"
                />
              </label>
            </div>
            </article>
          </ScrollReveal>

          {/* Pengaturan Jam Masuk, Batas Telat & Suara Kiosk */}
          <ScrollReveal delay={0.18}>
            <article className="hover-card bg-light-surface-container-lowest text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Jadwal &amp; Suara Kiosk QR
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Atur jam operasional presensi Dewan Guru, batas terlambat, dan bunyi konfirmasi scan.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="cfg-masuk-start"
                  className="font-body text-label-sm text-light-on-surface-variant"
                >
                  Mulai Masuk
                </label>
                <input
                  id="cfg-masuk-start"
                  type="time"
                  value={scheduleConfig.jamMasukStart}
                  onChange={(e) => updateScheduleConfig({ jamMasukStart: e.target.value })}
                  className="min-h-[42px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="cfg-batas-telat"
                  className="font-body text-label-sm text-light-on-surface-variant"
                >
                  Batas Telat
                </label>
                <input
                  id="cfg-batas-telat"
                  type="time"
                  value={scheduleConfig.batasTelat}
                  onChange={(e) => updateScheduleConfig({ batasTelat: e.target.value })}
                  className="min-h-[42px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="cfg-pulang-guru"
                  className="font-body text-label-sm text-light-on-surface-variant"
                >
                  Pulang Guru
                </label>
                <input
                  id="cfg-pulang-guru"
                  type="time"
                  value={scheduleConfig.jamPulangStart}
                  onChange={(e) => updateScheduleConfig({ jamPulangStart: e.target.value })}
                  className="min-h-[42px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="cfg-pulang-tu"
                  className="font-body text-label-sm text-light-on-surface-variant"
                >
                  Pulang Staf TU
                </label>
                <input
                  id="cfg-pulang-tu"
                  type="time"
                  value={scheduleConfig.jamPulangEnd}
                  onChange={(e) => updateScheduleConfig({ jamPulangEnd: e.target.value })}
                  className="min-h-[42px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface"
                />
              </div>
            </div>

            <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
              <label className="flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={scheduleConfig.soundEnabled}
                  onChange={(e) => updateScheduleConfig({ soundEnabled: e.target.checked })}
                  className="w-5 h-5 rounded text-light-primary border-light-outline-variant focus:ring-light-primary accent-light-primary"
                />
                <span className="font-body text-label-lg text-light-on-surface">
                  Suara Notifikasi Scan
                </span>
              </label>

              <button
                type="button"
                onClick={() => playScanChime('Tepat Waktu')}
                className="px-gutter-sm py-gutter-xs min-h-[36px] rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-label-sm text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
              >
                Tes Bunyi
              </button>
            </div>
            </article>
          </ScrollReveal>
          </ParallaxLayer>
        </aside>
      </main>

      {/* Modal Konfirmasi Hapus Data */}
      <AnimatePresence>
        {pendingDelete && (
          <motion.div
            key="delete-modal-backdrop"
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 z-50 bg-light-inverse-surface/60 backdrop-blur-[2px] flex items-center justify-center p-gutter-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant p-gutter-lg max-w-md w-full shadow-lg flex flex-col gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-headline-sm text-light-error"
                  aria-hidden="true"
                >
                  delete_forever
                </span>
                <h3 id="delete-modal-title" className="font-headline text-headline-sm text-light-on-surface">
                  Hapus Data Pegawai?
                </h3>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Apakah Anda yakin ingin menghapus data {pendingDelete.name} ({pendingDelete.role})
                dari daftar presensi?
              </p>
              <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => setPendingDelete(null)}
                  className="min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-label-lg text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
                >
                  Batal
                </button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={handleConfirmDelete}
                  className="min-h-[44px] px-gutter-md rounded-md bg-light-error text-light-on-error font-body text-label-lg hover:opacity-90 transition-opacity"
                >
                  Ya, Hapus Data
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
