interface AvatarProps {
  name: string;
  hue: number;
  size?: number;
  className?: string;
}

export function Avatar({ name, hue, size = 56, className = "" }: AvatarProps) {
  const initials = name
    .split(" ")
    .map(w => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const bg = `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${(hue + 60) % 360} 70% 45%))`;
  return (
    <div
      className={`flex items-center justify-center rounded-full font-display text-white shadow-glow ${className}`}
      style={{ width: size, height: size, background: bg, fontSize: size * 0.4 }}
      aria-label={name}
    >
      {initials}
    </div>
  );
}
