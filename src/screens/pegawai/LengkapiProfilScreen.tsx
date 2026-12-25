import { FormEvent, useState } from 'react';
import { ParallaxBackdrop } from '../../components/ParallaxLayer';
import { SchoolLogo } from '../../components/SchoolLogo';
import { ScrollReveal } from '../../components/ScrollReveal';
import { useAttendance } from '../../context/AttendanceContext';
import { AccessRole, UnitKerja } from '../../types';

const SCHOOL_BG_IMAGE =
  '/assets/aistudio/WhatsApp_Image_2026-08-19_at_11.14.40.jpeg_4c692690_2K_49d601b0.jpg';

type RequestedAccess = Exclude<AccessRole, 'Admin Utama'>;

interface LengkapiProfilScreenProps {
  onLogout: () => void;
}

export function LengkapiProfilScreen({ onLogout }: LengkapiProfilScreenProps) {
  const { cloudProfile, submitProfileOnboarding } = useAttendance();

  const initialStatus = cloudProfile?.profileStatus ?? 'incomplete';
  const [editing, setEditing] = useState(initialStatus !== 'pending');
  const [name, setName] = useState(
    cloudProfile?.requestedName || cloudProfile?.displayName || ''
  );
  const [niy, setNiy] = useState(cloudProfile?.requestedNiy || '');
  const [role, setRole] = useState(cloudProfile?.requestedRole || '');
  const [unit, setUnit] = useState<UnitKerja>(cloudProfile?.requestedUnit || 'Guru');
  const [requestedRoleAccess, setRequestedRoleAccess] = useState<RequestedAccess>(
    cloudProfile?.requestedRoleAccess || 'Pengguna'
  );
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const isPendingView = initialStatus === 'pending' && !editing;
  const isRejected = initialStatus === 'rejected';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !niy.trim() || !role.trim()) {
      setFeedback({ ok: false, message: 'Nama lengkap, NIY/NIP, dan jabatan wajib diisi.' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    const res = await submitProfileOnboarding({
      name: name.trim(),
      niy: niy.trim(),
      role: role.trim(),
      unit,
      requestedRoleAccess,
    });
    setSubmitting(false);
    setFeedback(res);
    if (res.ok) {
      setEditing(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-56px)] lg:min-h-screen w-full overflow-hidden flex items-center justify-center px-gutter-md sm:px-gutter-xl py-gutter-xl">
      <ParallaxBackdrop
        src={SCHOOL_BG_IMAGE}
        alt="Gedung SDIT Al Izzah Pohuwato"
        imgClassName="object-center"
        pointerStrength={14}
        scrollStrength={24}
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-light-background/70 via-light-background/60 to-light-background/85 pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-[520px]">
        <ScrollReveal className="w-full">
          <article className="bg-light-surface-container-lowest/95 backdrop-blur-md text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-11 h-11 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-1.5 flex items-center justify-center shrink-0">
                  <SchoolLogo alt="Logo SDIT Al Izzah Pohuwato" />
                </div>
                <div className="flex flex-col min-w-0">
                  <h1 className="font-headline text-headline-sm text-light-primary truncate">
                    {isPendingView ? 'Menunggu Persetujuan' : 'Lengkapi Profil Anda'}
                  </h1>
                  <p className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                    {cloudProfile?.email}
                  </p>
                </div>
              </div>
            </header>

            {isPendingView ? (
              <div className="flex flex-col gap-gutter-md">
                <div className="p-gutter-md rounded-lg bg-warning-container/60 border border-gold-accent/50 flex items-start gap-gutter-sm">
                  <span
                    className="material-symbols-outlined text-headline-sm text-warning shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    hourglass_top
                  </span>
                  <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-title-md text-light-on-surface">
                      Pengajuan Anda Sedang Ditinjau Admin
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                      Begitu Admin Utama menyetujui data Anda, halaman presensi QR akan terbuka otomatis di layar ini.
                    </p>
                  </div>
                </div>

                <dl className="rounded-lg border border-light-outline-variant bg-light-surface-container-low divide-y divide-light-outline-variant text-body-md">
                  <div className="px-gutter-md py-gutter-xs flex items-center justify-between gap-gutter-sm">
                    <dt className="text-light-on-surface-variant">Nama</dt>
                    <dd className="font-medium text-right">{cloudProfile?.requestedName || cloudProfile?.displayName}</dd>
                  </div>
                  <div className="px-gutter-md py-gutter-xs flex items-center justify-between gap-gutter-sm">
                    <dt className="text-light-on-surface-variant">NIY / NIP</dt>
                    <dd className="font-mono text-mono-sm text-right">{cloudProfile?.requestedNiy || '—'}</dd>
                  </div>
                  <div className="px-gutter-md py-gutter-xs flex items-center justify-between gap-gutter-sm">
                    <dt className="text-light-on-surface-variant">Jabatan</dt>
                    <dd className="text-right">{cloudProfile?.requestedRole || '—'}</dd>
                  </div>
                  <div className="px-gutter-md py-gutter-xs flex items-center justify-between gap-gutter-sm">
                    <dt className="text-light-on-surface-variant">Unit Kerja</dt>
                    <dd className="text-right">{cloudProfile?.requestedUnit || 'Guru'}</dd>
                  </div>
                  <div className="px-gutter-md py-gutter-xs flex items-center justify-between gap-gutter-sm">
                    <dt className="text-light-on-surface-variant">Peran Diajukan</dt>
                    <dd className="text-right">
                      {cloudProfile?.requestedRoleAccess === 'Pemantau'
                        ? 'Kepala Sekolah'
                        : cloudProfile?.requestedRoleAccess === 'Direktur Pendidikan'
                        ? 'Direktur Pendidikan'
                        : 'Guru / Staf'}
                    </dd>
                  </div>
                </dl>

                {feedback && (
                  <p
                    role="status"
                    className={`p-gutter-sm rounded-md font-body text-label-sm ${
                      feedback.ok
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-light-error-container text-light-on-error-container'
                    }`}
                  >
                    {feedback.message}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setFeedback(null);
                      setEditing(true);
                    }}
                    className="flex-1 min-h-[44px] px-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container transition-colors"
                  >
                    Ubah Data Pengajuan
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="min-h-[44px] px-gutter-md rounded-md border border-light-outline-variant text-light-error font-body text-label-lg hover:bg-light-error-container/50 transition-colors"
                  >
                    Keluar
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  Karena ini login Google pertama Anda, silakan lengkapi identitas singkat agar Admin Utama dapat menyetujui dan mengaktifkan akun presensi Anda.
                </p>

                {isRejected && (
                  <div
                    role="alert"
                    className="p-gutter-sm rounded-md bg-light-error-container text-light-on-error-container font-body text-label-sm flex items-start gap-gutter-xs"
                  >
                    <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                      error
                    </span>
                    <div className="flex flex-col">
                      <span className="font-semibold">Pengajuan sebelumnya perlu diperbaiki</span>
                      <span>
                        {cloudProfile?.approvalNote || 'Silakan periksa kembali data Anda lalu kirim ulang.'}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="onb-name" className="font-body text-label-sm text-light-on-surface-variant">
                    Nama Lengkap &amp; Gelar
                  </label>
                  <input
                    id="onb-name"
                    type="text"
                    required
                    maxLength={140}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Ustadzah Dewi Kartika, S.Pd"
                    className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="onb-niy" className="font-body text-label-sm text-light-on-surface-variant">
                      NIY / NIP
                    </label>
                    <input
                      id="onb-niy"
                      type="text"
                      required
                      maxLength={40}
                      value={niy}
                      onChange={(e) => setNiy(e.target.value)}
                      placeholder="19920518 201809 2 008"
                      className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface"
                    />
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="onb-role" className="font-body text-label-sm text-light-on-surface-variant">
                      Jabatan
                    </label>
                    <input
                      id="onb-role"
                      type="text"
                      required
                      maxLength={100}
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Guru Kelas III B"
                      className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="onb-unit" className="font-body text-label-sm text-light-on-surface-variant">
                      Unit Kerja
                    </label>
                    <select
                      id="onb-unit"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value as UnitKerja)}
                      className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
                    >
                      <option value="Guru">Guru</option>
                      <option value="Tata Usaha">Tata Usaha</option>
                      <option value="Yayasan">Yayasan</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="onb-access"
                      className="font-body text-label-sm text-light-on-surface-variant"
                    >
                      Peran yang Diajukan
                    </label>
                    <select
                      id="onb-access"
                      value={requestedRoleAccess}
                      onChange={(e) => {
                        const next = e.target.value as RequestedAccess;
                        setRequestedRoleAccess(next);
                        if (next === 'Direktur Pendidikan') {
                          setUnit('Yayasan');
                        }
                      }}
                      className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface"
                    >
                      <option value="Pengguna">Guru / Staf</option>
                      <option value="Pemantau">Kepala Sekolah</option>
                      <option value="Direktur Pendidikan">Direktur Pendidikan</option>
                    </select>
                  </div>
                </div>

                {feedback && (
                  <p
                    role="alert"
                    className={`p-gutter-sm rounded-md font-body text-label-sm ${
                      feedback.ok
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-light-error-container text-light-on-error-container'
                    }`}
                  >
                    {feedback.message}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row gap-gutter-sm pt-gutter-xs">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg rounded-md bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container transition-colors disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      send
                    </span>
                    <span>{submitting ? 'Mengirim...' : 'Kirim Pengajuan Profil'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="min-h-[48px] px-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container transition-colors"
                  >
                    Keluar
                  </button>
                </div>

                <p className="font-body text-label-sm text-light-on-surface-variant text-center">
                  Peran akhir akan ditetapkan oleh Admin Utama saat menyetujui akun Anda.
                </p>
              </form>
            )}
          </article>
        </ScrollReveal>
      </div>
    </div>
  );
}
