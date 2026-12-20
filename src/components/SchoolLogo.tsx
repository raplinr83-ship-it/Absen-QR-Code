import { useState } from 'react';

const STITCH_LOGO_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrDhIFa3GSTW31WeDegBafHAfFbvQA0tdL05YFBHmaYURBn2-9RRsjNPI_9oF0kD6hQhcQNrg1cIP1W8eqGTEj0lOpyAxzKv60tMZgTAOgNFfvttDpCYZDEHFq4Q_VKJKwmv6lNIQFzbvMy5x6DaxVQnhRsAvy2_u84MpxUN7nMKe13m8OIRiN9MuxgrmabAAkyoiQDou1a2HqjpsPTq7qcyrj2hBvs-Rt4UFMjh_jNLV-zhTh0r6KfexxA';

interface SchoolLogoProps {
  className?: string;
  alt?: string;
}

export function SchoolLogo({
  className = 'w-full h-full object-contain',
  alt = 'Logo SDIT Al Izzah Pohuwato',
}: SchoolLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <svg
        viewBox="0 0 64 64"
        className={className}
        role="img"
        aria-label={alt || 'Logo SDIT Al Izzah Pohuwato'}
      >
        <circle cx="32" cy="32" r="30" fill="#2A4900" />
        <circle cx="32" cy="32" r="26" fill="none" stroke="#C89316" strokeWidth="2.5" />
        <path
          d="M18 40 C22 36, 28 36, 32 40 C36 36, 42 36, 46 40 L46 24 C42 20, 36 20, 32 24 C28 20, 22 20, 18 24 Z"
          fill="#FFFFFF"
        />
        <path d="M32 24 L32 40" stroke="#2A4900" strokeWidth="2" />
        <circle cx="32" cy="15" r="3" fill="#C89316" />
      </svg>
    );
  }

  return (
    <img
      src={STITCH_LOGO_URL}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={className}
    />
  );
}
