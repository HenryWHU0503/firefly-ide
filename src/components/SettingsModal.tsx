import { useState, useEffect } from 'react';
import { X, Type } from 'lucide-react';
import { useThemeStore } from '@/hooks/useThemeStore';
import ThemeToggle from './ThemeToggle';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { fontSize, setFontSize } = useThemeStore();
  const [localFontSize, setLocalFontSize] = useState(fontSize);

  useEffect(() => {
    setLocalFontSize(fontSize);
  }, [fontSize, isOpen]);

  const handleFontSizeChange = (value: number) => {
    setLocalFontSize(value);
    setFontSize(value);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--volc-border-light)] bg-[var(--volc-surface-light)] p-5 shadow-2xl dark:border-[var(--volc-border-dark)] dark:bg-[var(--volc-surface-dark)]">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--volc-text-light)] dark:text-[var(--volc-text-dark)]">
            设置
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[var(--volc-text-light)] dark:text-[var(--volc-text-dark)]">
              深色模式
            </span>
            <ThemeToggle size="sm" />
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Type size={18} className="text-[var(--volc-blue)] dark:text-[var(--volc-cyan)]" />
              <span className="text-sm font-medium text-[var(--volc-text-light)] dark:text-[var(--volc-text-dark)]">
                字体大小
              </span>
              <span className="ml-auto text-xs text-gray-500 dark:text-gray-400">{localFontSize}px</span>
            </div>
            <input
              type="range"
              min={12}
              max={20}
              step={1}
              value={localFontSize}
              onChange={(e) => handleFontSizeChange(parseInt(e.target.value, 10))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-gray-200 accent-[var(--volc-blue)] dark:bg-gray-700 dark:accent-[var(--volc-cyan)]"
            />
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-gray-400 dark:text-gray-500">
          Mobile IDE v1.0 · 为手机编码而生
        </div>
      </div>
    </div>
  );
}
