import { getAvatar } from '../config/avatars';

const SIZES = {
  sm: 'h-8 w-8 text-base rounded-lg',
  md: 'h-11 w-11 text-xl rounded-xl',
  lg: 'h-16 w-16 text-3xl rounded-2xl',
  xl: 'h-20 w-20 text-4xl rounded-2xl',
};

export function Avatar({ id, size = 'md', className = '' }) {
  const avatar = getAvatar(id);
  const sizeClass = SIZES[size] || SIZES.md;

  return (
    <div
      title={avatar.label}
      className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br ${avatar.bg} ${sizeClass} shadow-lg shadow-black/30 ring-1 ring-white/15 select-none ${className}`}
    >
      <span role="img" aria-label={avatar.label}>
        {avatar.emoji}
      </span>
    </div>
  );
}
