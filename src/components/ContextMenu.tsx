import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';

export interface MenuItem {
  label: string;
  hint?: string;
  danger?: boolean;
  separator?: boolean;
  run: () => void;
}

export interface MenuState {
  x: number;
  y: number;
  items: MenuItem[];
}

/** VS Code-style context menu: right-click on desktop, long-press on mobile. */
export default function ContextMenu({ menu, onClose }: { menu: MenuState; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('pointerdown', close, true);
    window.addEventListener('keydown', key);
    window.addEventListener('resize', onClose);
    return () => {
      window.removeEventListener('pointerdown', close, true);
      window.removeEventListener('keydown', key);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);

  const width = 230;
  const estHeight = menu.items.length * 36 + 16;
  const x = Math.min(menu.x, window.innerWidth - width - 8);
  const y = Math.min(menu.y, window.innerHeight - estHeight - 8);

  return (
    <motion.div
      ref={ref}
      role="menu"
      initial={{ opacity: 0, scale: 0.96, y: -4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 520, damping: 36 }}
      className="glass fixed z-[95] origin-top-left overflow-hidden rounded-xl border border-[var(--volc-border-light)] py-1.5 shadow-[0_12px_40px_rgba(38,37,30,0.18)] dark:border-[var(--volc-border-dark)]"
      style={{ left: Math.max(8, x), top: Math.max(8, y), width }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {menu.items.map((item, i) =>
        item.separator ? (
          <div key={i} className="mx-2 my-1.5 border-t border-[var(--volc-border-light)] dark:border-[var(--volc-border-dark)]" />
        ) : (
          <button
            key={i}
            role="menuitem"
            onClick={() => { onClose(); item.run(); }}
            className={[
              'flex w-full items-center gap-2 px-3.5 py-2 text-left text-[13px] transition-colors',
              item.danger
                ? 'text-[#cf2d56] hover:bg-red-50 dark:hover:bg-red-500/10'
                : 'text-stone-700 hover:bg-[#efeee8] dark:text-stone-200 dark:hover:bg-white/10',
            ].join(' ')}
          >
            <span className="flex-1 truncate">{item.label}</span>
            {item.hint && <span className="shrink-0 font-mono text-[10px] text-stone-400">{item.hint}</span>}
          </button>
        ),
      )}
    </motion.div>
  );
}

/** Long-press helper for touch: returns handlers to spread on an element. */
export function longPressHandlers(onLongPress: (x: number, y: number) => void, ms = 480) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let startX = 0;
  let startY = 0;
  const cancel = () => { if (timer) { clearTimeout(timer); timer = null; } };
  return {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0];
      startX = t.clientX; startY = t.clientY;
      cancel();
      timer = setTimeout(() => {
        navigator.vibrate?.(15);
        onLongPress(startX, startY);
      }, ms);
    },
    onTouchMove: (e: React.TouchEvent) => {
      const t = e.touches[0];
      if (Math.hypot(t.clientX - startX, t.clientY - startY) > 10) cancel();
    },
    onTouchEnd: cancel,
    onTouchCancel: cancel,
  };
}
