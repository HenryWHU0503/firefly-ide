import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '@/hooks/useThemeStore';
import Switch from './Switch';

interface ThemeToggleProps {
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

export default function ThemeToggle({ size = 'md', showLabel = false }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useThemeStore();
  const iconSize = size === 'sm' ? 12 : 14;
  return (
    <div className="flex items-center gap-2">
      <Switch
        checked={isDark}
        onChange={() => toggleTheme()}
        label={isDark ? '切换到浅色模式' : '切换到深色模式'}
        size={size}
      >
        {isDark
          ? <Moon size={iconSize} className="text-[#26251e]" />
          : <Sun size={iconSize} className="text-amber-500" />}
      </Switch>
      {showLabel && (
        <span className="text-sm text-[var(--volc-text-light)] dark:text-[var(--volc-text-dark)]">
          {isDark ? '深色模式' : '浅色模式'}
        </span>
      )}
    </div>
  );
}
