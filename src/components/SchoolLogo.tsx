const SCHOOL_LOGO_SRC = '/assets/aistudio/LOGO_SD_957a9b6e.png';

interface SchoolLogoProps {
  className?: string;
  alt?: string;
}

export function SchoolLogo({
  className = 'w-full h-full object-contain',
  alt = 'Logo SDIT Al Izzah Pohuwato',
}: SchoolLogoProps) {
  return (
    <img
      src={SCHOOL_LOGO_SRC}
      alt={alt}
      className={className}
    />
  );
}
