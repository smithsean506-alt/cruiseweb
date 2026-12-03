interface BrandMarkProps {
  size?: number;
  className?: string;
  strokeWidth?: number;
}

export function BrandMark({ size = 24, className = "" }: BrandMarkProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 48"
      width={size * 1.45}
      height={size * 0.76}
      className={className}
      fill="currentColor"
      focusable="false"
    >
      <path d="M48 24C43 12 35 6 24 6 13 6 8 13 0 12c2 15 10 25 24 25 10 0 17-5 24-12 7 7 14 12 24 12 14 0 22-10 24-25-8 1-13-6-24-6-11 0-19 6-24 18Z" />
    </svg>
  );
}