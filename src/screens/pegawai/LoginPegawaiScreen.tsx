import { FormEvent, useState } from 'react';
import { ParallaxBackdrop } from '../../components/ParallaxLayer';
import { PWAInstallButton } from '../../components/PWAInstallButton';
import { SchoolLogo } from '../../components/SchoolLogo';
import { ScrollReveal } from '../../components/ScrollReveal';
import { useAttendance } from '../../context/AttendanceContext';

const SCHOOL_BG_IMAGE =
  '/assets/aistudio/WhatsApp_Image_2026-08-19_at_11.14.40.jpeg_4c692690_2K_49d601b0.jpg';

interface LoginPegawaiScreenProps {
  onLoginSuccess: () => void;
}

export function LoginPegawaiScreen({ onLoginSuccess }: LoginPegawaiScreenProps) {
  const { loginEmployee, loginWithGoogle } = useAttendance();
  const [username, setUsername] = useState('');
  const [nip, setNip] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  const handleGoogleLogin = async () => {
    setError(null);
    setGoogleBusy(true);
    try {
      const res = await loginWithGoogle();
      if (!res.ok) {
        setError(res.error ?? 'Gagal masuk dengan Google.');
        return;
      }
      onLoginSuccess();
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = loginEmployee(username, nip);
    if (!res.ok) {
      setError(res.error ?? 'Gagal masuk.');
      return;
    }
    setError(null);
    onLoginSuccess();
  };

  return (
    <div className="relative min-h-[calc(100vh-56px)] lg:min-h-screen w-full overflow-hidden flex items-center justify-center lg:justify-end px-gutter-md sm:px-gutter-xl py-gutter-xl">
      {/* Latar Belakang Gambar Sekolah SDIT Al Izzah Pohuwato dengan Efek Parallax */}
      <ParallaxBackdrop
        src={SCHOOL_BG_IMAGE}
        alt="Gedung SDIT Al Izzah Pohuwato"
        imgClassName="object-left lg:object-center"
        pointerStrength={14}
        scrollStrength={28}
      />

      {/* Lapisan Scrim Kontras Lembut agar Kartu Login Tetap Terbaca Jelas */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-light-background/55 via-light-background/45 to-light-background/75 lg:bg-gradient-to-r lg:from-transparent lg:via-light-background/20 lg:to-light-background/75 pointer-events-none"
      />

      {/* Kontainer Kartu Login */}
      <div className="relative z-10 w-full max-w-[430px] flex flex-col gap-gutter-md">
        {/* Kartu Login Pegawai */}
        <ScrollReveal className="w-full">
          <main className="w-full">
          <article className="bg-light-surface-container-lowest/95 backdrop-blur-md text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
            {/* Identitas Sekolah di dalam Kartu */}
            <header className="flex items-center gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
              <div className="w-12 h-12 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-1.5 flex items-center justify-center shrink-0">
                <SchoolLogo alt="Logo SDIT Al Izzah Pohuwato" />
              </div>
              <div className="flex flex-col min-w-0">
                <h1 className="font-headline text-headline-sm text-light-primary truncate">
                  SDIT Al Izzah Pohuwato
                </h1>
                <p className="font-body text-label-sm text-light-on-surface-variant truncate">
                  Presensi QR Code Guru &amp; Tata Usaha
                </p>
              </div>
            </header>

            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Assalamu&apos;alaikum, Silakan Masuk
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                Masuk dengan Akun Google sekolah atau gunakan Username dan NIP terdaftar.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleBusy}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[48px] rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-body text-label-lg transition-colors duration-state-change hover:bg-light-surface-container disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{googleBusy ? 'Membuka Login Google...' : 'Masuk dengan Akun Google'}</span>
            </button>

            <div className="flex items-center gap-gutter-sm" aria-hidden="true">
              <span className="h-px flex-1 bg-light-outline-variant" />
              <span className="font-body text-label-sm text-light-on-surface-variant whitespace-nowrap">
                atau masuk manual
              </span>
              <span className="h-px flex-1 bg-light-outline-variant" />
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="login-username" className="font-body text-label-lg text-light-on-surface">
                  Username
                </label>
                <div className="relative">
                  <span
                    className="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    person
                  </span>
                  <input
                    id="login-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: siti.rahmawati"
                    className="w-full min-h-[48px] pl-10 pr-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="login-nip" className="font-body text-label-lg text-light-on-surface">
                  NIP
                </label>
                <div className="relative">
                  <span
                    className="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    badge
                  </span>
                  <input
                    id="login-nip"
                    type="text"
                    inputMode="numeric"
                    required
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                    placeholder="Contoh: 19890412 201503 2 001"
                    className="w-full min-h-[48px] pl-10 pr-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-gutter-sm rounded-md bg-light-error-container text-light-on-error-container font-body text-label-sm flex items-start gap-gutter-xs"
                >
                  <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                    error
                  </span>
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[48px] rounded-md bg-light-primary text-light-on-primary font-body text-label-lg transition-colors duration-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary mt-gutter-xs"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  login
                </span>
                <span>Masuk ke Aplikasi</span>
              </button>
            </form>

            {/* Tombol Pasang Aplikasi & Catatan Bantuan */}
            <footer className="flex flex-col items-center text-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
              <PWAInstallButton />
              <p className="font-body text-label-sm text-light-on-surface-variant text-balance">
                Lupa Username atau NIP? Hubungi Operator Sekolah (Tata Usaha) untuk verifikasi akun Anda.
              </p>
            </footer>
          </article>
          </main>
        </ScrollReveal>
      </div>
    </div>
  );
}
