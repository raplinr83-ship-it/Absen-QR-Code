import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export function PWAInstallButton({ compact = false, className = '' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isInIframe, promptInstall } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await promptInstall();
      if (outcome === 'unavailable') {
        setShowGuideModal(true);
      }
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title="Pasang aplikasi di layar utama HP atau tablet"
        className={`inline-flex items-center justify-center gap-gutter-xs rounded-md font-body transition-colors duration-state-change whitespace-nowrap shrink-0 ${
          compact
            ? 'px-gutter-sm py-gutter-xs text-label-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
            : 'w-full px-gutter-md py-gutter-sm min-h-[44px] text-label-lg bg-light-surface-container-lowest border border-light-primary text-light-primary hover:bg-light-surface-container'
        } ${className}`}
      >
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
          install_mobile
        </span>
        <span>{compact ? 'Pasang Aplikasi' : 'Pasang di Layar Utama HP'}</span>
      </button>

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-[70] bg-light-inverse-surface/60 backdrop-blur-[2px] flex items-center justify-center p-gutter-md"
        >
          <div className="bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-xl max-w-sm w-full p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-headline-sm text-light-primary" aria-hidden="true">
                  install_mobile
                </span>
                <h2 id="pwa-guide-title" className="font-headline text-headline-sm text-light-on-surface">
                  Pasang di Layar HP
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup panduan"
                onClick={() => setShowGuideModal(false)}
                className="text-light-on-surface-variant hover:text-light-on-surface"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>

            {isInIframe && (
              <p className="p-gutter-sm rounded-md bg-warning-container text-on-warning-container font-body text-label-sm">
                Jika dibuka dari pratinjau tersemat, buka aplikasi langsung di tab peramban baru terlebih dahulu agar menu pemasangan muncul.
              </p>
            )}

            {isIOS ? (
              <ol className="flex flex-col gap-gutter-xs font-body text-body-md text-light-on-surface-variant list-decimal pl-5">
                <li>Buka halaman ini menggunakan Safari di iPhone atau iPad.</li>
                <li>Ketuk tombol <strong className="text-light-on-surface">Bagikan (Share)</strong> di bagian bawah layar.</li>
                <li>Pilih <strong className="text-light-on-surface">Tambah ke Layar Utama</strong>, lalu ketuk <strong className="text-light-on-surface">Tambah</strong>.</li>
              </ol>
            ) : (
              <ol className="flex flex-col gap-gutter-xs font-body text-body-md text-light-on-surface-variant list-decimal pl-5">
                <li>Buka halaman ini di Chrome atau peramban HP Anda.</li>
                <li>Ketuk menu <strong className="text-light-on-surface">titik tiga (⋮)</strong> di pojok kanan atas.</li>
                <li>Pilih <strong className="text-light-on-surface">Instal aplikasi</strong> atau <strong className="text-light-on-surface">Tambahkan ke layar utama</strong>.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full min-h-[44px] rounded-md bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
