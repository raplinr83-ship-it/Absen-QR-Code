import jsQR from 'jsqr';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { SchoolLogo } from '../../components/SchoolLogo';
import { useAttendance } from '../../context/AttendanceContext';
import { PegawaiScreen } from '../../types';
import { MobileBottomNav } from './MobileBottomNav';

interface ScannerQrScreenProps {
  onNavigate: (screen: PegawaiScreen) => void;
  onScanSuccess: () => void;
}

export function ScannerQrScreen({ onNavigate, onScanSuccess }: ScannerQrScreenProps) {
  const { kioskSession, currentUser, recordEmployeeScan, validateAndRecordScan } = useAttendance();
  const isAdminUtama = currentUser?.access === 'Admin Utama';
  const [flashOn, setFlashOn] = useState(false);
  const [frontCam, setFrontCam] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [scanError, setScanError] = useState<string | null>(null);
  const [liveClock, setLiveClock] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} WITA`;
  });
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastInvalidRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      const d = new Date();
      setLiveClock(
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} WITA`
      );
    }, 10000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Decode live camera frames for real QR codes
  useEffect(() => {
    if (!cameraActive) return;
    let cancelled = false;
    let rafId = 0;

    const scanFrame = () => {
      if (cancelled) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (w > 0 && h > 0) {
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, w, h);
            const imageData = ctx.getImageData(0, 0, w, h);
            const decoded = jsQR(imageData.data, w, h, { inversionAttempts: 'dontInvert' });
            if (decoded?.data) {
              const code = decoded.data.trim();
              const now = Date.now();
              if (
                lastInvalidRef.current.code !== code ||
                now - lastInvalidRef.current.at > 2500
              ) {
                const res = validateAndRecordScan(code);
                if (res.ok) {
                  setScanError(null);
                  stopCamera();
                  onScanSuccess();
                  return;
                }
                lastInvalidRef.current = { code, at: now };
                setScanError(res.error ?? 'Kode QR tidak cocok dengan sesi Kiosk aktif.');
              }
            }
          }
        }
      }
      rafId = requestAnimationFrame(scanFrame);
    };

    rafId = requestAnimationFrame(scanFrame);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [cameraActive, validateAndRecordScan, stopCamera, onScanSuccess]);

  const toggleLiveCamera = async () => {
    if (cameraActive) {
      stopCamera();
      setCameraError(null);
      return;
    }

    try {
      setCameraError(null);
      setScanError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: frontCam ? 'user' : 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      setCameraError('Akses kamera tidak tersedia di peramban ini. Gunakan input kode sesi aktif.');
      setCameraActive(false);
    }
  };

  const handleToggleCameraFacing = async () => {
    const nextFront = !frontCam;
    setFrontCam(nextFront);
    if (cameraActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: nextFront ? 'user' : 'environment' },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        setCameraActive(false);
      }
    }
  };

  const handleSimulateScan = () => {
    setScanError(null);
    recordEmployeeScan();
    onScanSuccess();
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateAndRecordScan(manualCode);
    if (!res.ok) {
      setScanError(res.error ?? 'Kode sesi tidak valid atau sudah kedaluwarsa.');
      return;
    }
    setScanError(null);
    setManualCode('');
    onScanSuccess();
  };

  return (
    <div className="min-h-[calc(100vh-52px)] flex flex-col max-w-[430px] mx-auto pb-24">
      {/* Header Atas */}
      <header className="px-gutter-md py-gutter-md bg-light-surface-container-lowest border-b border-light-outline-variant flex items-center justify-between gap-gutter-sm sticky top-0 z-10">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-xs flex items-center justify-center shrink-0">
            <SchoolLogo />
          </div>
          <div className="flex flex-col">
            <h1 className="font-headline text-headline-sm text-light-on-surface">
              Scan QR Absensi
            </h1>
            <span className="font-body text-label-sm text-light-on-surface-variant">
              SDIT Al Izzah Pohuwato
            </span>
          </div>
        </div>

        <span
          role="status"
          className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container shrink-0"
        >
          <span className="material-symbols-outlined text-label-sm" aria-hidden="true">
            schedule
          </span>
          <span className="font-body text-label-sm">
            {kioskSession === 'masuk' ? 'Sesi Pagi' : 'Sesi Pulang'}
          </span>
        </span>
      </header>

      {/* Konten Utama Scanner */}
      <main className="flex-1 px-gutter-md py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Kartu Viewfinder Kamera */}
        <article className="bg-light-surface-container-lowest text-light-on-surface rounded-xl border border-light-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-md">
          {/* Area Kamera */}
          <div className="relative w-full aspect-square rounded-lg bg-dark-surface-container-low text-dark-on-surface overflow-hidden flex flex-col items-center justify-between p-gutter-md">
            {cameraActive && (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}

            {flashOn && (
              <div className="absolute inset-0 bg-gold-accent/10 pointer-events-none" />
            )}

            {/* Kontrol Atas Kamera */}
            <div className="w-full flex items-center justify-between gap-gutter-sm z-10">
              <button
                type="button"
                onClick={toggleLiveCamera}
                className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-dark-surface-container-high text-dark-on-surface hover:bg-dark-surface-bright transition-colors duration-state-change"
              >
                <span
                  className="material-symbols-outlined text-label-sm text-dark-primary"
                  aria-hidden="true"
                >
                  videocam
                </span>
                <span className="font-body text-label-sm">
                  {cameraActive
                    ? frontCam
                      ? 'Kamera Depan'
                      : 'Kamera Aktif'
                    : frontCam
                    ? 'Kamera Depan'
                    : 'Kamera Siap'}
                </span>
              </button>

              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => setFlashOn((f) => !f)}
                  aria-label="Nyalakan lampu kilat"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-dark-surface-container-high text-dark-on-surface hover:bg-dark-surface-bright transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-md">
                    {flashOn ? 'flash_on' : 'flash_off'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleCameraFacing}
                  aria-label="Ganti kamera"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-dark-surface-container-high text-dark-on-surface hover:bg-dark-surface-bright transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-md">cameraswitch</span>
                </button>
              </div>
            </div>

            {/* Bingkai Fokus QR */}
            <div className="relative w-52 h-52 flex items-center justify-center z-10">
              <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-gold-accent rounded-tl-md" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-gold-accent rounded-tr-md" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-gold-accent rounded-bl-md" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-gold-accent rounded-br-md" />

              <div className="flex flex-col items-center gap-gutter-xs text-center px-gutter-md">
                <span
                  className="material-symbols-outlined text-headline-lg-mobile text-dark-on-surface-variant"
                  aria-hidden="true"
                >
                  qr_code_2
                </span>
                <span className="font-body text-label-sm text-dark-on-surface-variant">
                  Posisikan QR di dalam kotak
                </span>
              </div>
            </div>

            {/* Keterangan Sesi di Bawah Viewfinder */}
            <div className="w-full flex items-center justify-center z-10">
              <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums">
                {liveClock} • Dewan Guru
              </span>
            </div>
            <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
          </div>

          {cameraError && (
            <p className="font-body text-label-sm text-warning text-center">{cameraError}</p>
          )}

          {scanError && (
            <div
              role="alert"
              className="p-gutter-sm rounded-md bg-light-error-container text-light-on-error-container font-body text-label-sm flex items-start gap-gutter-xs"
            >
              <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                error
              </span>
              <span>{scanError}</span>
            </div>
          )}

          {/* Instruksi & Tombol Simulasi */}
          <div className="flex flex-col gap-gutter-sm">
            <p className="font-body text-body-md text-light-on-surface-variant text-center text-pretty">
              Arahkan kamera ke kode QR pada layar kiosk Dewan Guru untuk mencatat{' '}
              {kioskSession === 'masuk' ? 'Absen Masuk' : 'Absen Pulang'}.
            </p>

            {isAdminUtama && (
              <button
                type="button"
                onClick={handleSimulateScan}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[48px] rounded-md bg-light-primary text-light-on-primary font-body text-label-lg transition-colors duration-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  qr_code_scanner
                </span>
                <span>Simulasi Scan Berhasil</span>
              </button>
            )}
          </div>
        </article>

        {/* Opsi Input Kode Sesi Manual */}
        <section className="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex flex-col">
              <h2 className="font-headline text-title-md text-light-on-surface">
                Kendala Kamera?
              </h2>
              <p className="font-body text-label-sm text-light-on-surface-variant">
                Masukkan kode sesi aktif yang tampil di bawah QR Kiosk Dewan Guru.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setManualOpen((o) => !o);
                setScanError(null);
              }}
              className="px-gutter-sm py-gutter-xs rounded-md bg-light-surface-container border border-light-outline-variant font-body text-label-sm text-light-on-surface hover:bg-light-surface-container-high transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              Input Kode
            </button>
          </div>

          {manualOpen && (
            <form onSubmit={handleManualSubmit} className="flex flex-col gap-gutter-xs pt-gutter-xs">
              <div className="flex items-center gap-gutter-sm">
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => {
                    setManualCode(e.target.value);
                    if (scanError) setScanError(null);
                  }}
                  placeholder="Contoh: AIZ-PG-261215-0712"
                  required
                  className="flex-1 min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-gutter-md rounded-md bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container transition-colors duration-state-change shrink-0"
                >
                  Kirim
                </button>
              </div>
              <p className="font-body text-label-sm text-light-on-surface-variant">
                Kode harus sama persis dengan kode aktif di layar Kiosk dan belum kedaluwarsa.
              </p>
            </form>
          )}
        </section>
      </main>

      <MobileBottomNav activeScreen="scanner" onNavigate={onNavigate} />
    </div>
  );
}
