import { motion } from 'motion/react';

/**
 * Spring switch (Animate UI style). The old implementation positioned the
 * thumb with translate only and no `left`, so it overflowed the track.
 */
export default function Switch({
  checked,
  onChange,
  label,
  size = 'md',
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  size?: 'sm' | 'md';
  children?: React.ReactNode;
}) {
  const track = size === 'sm' ? 'h-6 w-11' : 'h-7 w-12';
  const thumb = size === 'sm' ? 'h-5 w-5' : 'h-6 w-6';
  const travel = size === 'sm' ? 20 : 20;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={[
        'relative shrink-0 rounded-full transition-colors duration-200',
        track,
        checked ? 'bg-[var(--volc-blue)]' : 'bg-stone-300 dark:bg-stone-600',
      ].join(' ')}
    >
      <motion.span
        className={`absolute left-0.5 top-0.5 flex items-center justify-center rounded-full bg-white shadow ${thumb}`}
        animate={{ x: checked ? travel : 0 }}
        transition={{ type: 'spring', stiffness: 500, damping: 32, mass: 0.7 }}
        whileTap={{ scale: 0.92 }}
      >
        {children}
      </motion.span>
    </button>
  );
}
