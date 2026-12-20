import { QRCodeSVG } from 'qrcode.react';

interface QrMatrixSvgProps {
  value?: string;
  seed?: number;
  finderColor?: string;
  size?: number;
}

export function QrMatrixSvg({
  value,
  seed = 712,
  finderColor = '#2A4900',
  size = 248,
}: QrMatrixSvgProps) {
  const qrValue = value?.trim() || `AIZ-PG-KIOSK-${seed}`;

  return (
    <div
      className="w-[240px] h-[240px] sm:w-[260px] sm:h-[260px] flex items-center justify-center bg-light-surface-bright"
      role="img"
      aria-label={`QR Code Presensi SDIT Al Izzah Pohuwato (${qrValue})`}
    >
      <QRCodeSVG
        value={qrValue}
        size={size}
        level="H"
        bgColor="#FFFFFF"
        fgColor={finderColor === '#B6191A' ? '#4B0A0B' : '#1A1C16'}
        includeMargin={false}
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
}
