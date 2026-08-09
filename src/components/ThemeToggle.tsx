import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '@/hooks/useThemeStore';

interface ThemeToggleProps {
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

export default function ThemeToggle({ size = 'md', showLabel = false }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useThemeStore();

  const trackSize = size === 'sm' ? 'h-6 w-11' : 'h-7 w-12';
  const thumbSize = size === 'sm' ? 'h-5 w-5' : 'h-6 w-6';
  const iconSize = size === 'sm' ? 12 : 14;
  const translate = isDark ? 'translate-x-6' : size === 'sm' ? 'translate-x-0.5' : 'translate-x-0.5';

  return (
    <button
      onClick={toggleTheme}
      className="flex items-center gap-2"
      aria-label={isDark ? '切换到浅色模式' : '切换到深色模式'}
      role="switch"
      aria-checked={isDark}
    >
      <div
        className={[
          'relative rounded-full transition-colors duration-200',
          trackSize,
          isDark ? 'bg-[var(--volc-cyan)]' : 'bg-gray-300 dark:bg-gray-600',
        ].join(' ')}
      >
        <span
          className={[
            'absolute top-0.5 flex items-center justify-center rounded-full bg-white shadow transition-transform duration-200',
            thumbSize,
            translate,
          ].join(' ')}
        >
          {isDark ? (
            <Moon size={iconSize} className="text-[var(--volc-cyan)]" />
          ) : (
            <Sun size={iconSize} className="text-amber-500" />
          )}
        </span>
      </div>
      {showLabel && (
        <span className="text-sm text-[var(--volc-text-light)] dark:text-[var(--volc-text-dark)]">
          {isDark ? '深色模式' : '浅色模式'}
        </span>
      )}
    </button>
  );
}
