/**
 * Motion Primitives (ibelick/motion-primitives, MIT License)
 * Adapted for Firefly: cn() inlined, `enabled` prop wired to the
 * in-app animation toggle. Upstream: https://motion-primitives.com
 */
import React, { useEffect, useMemo, useRef, useState, Children } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type Transition,
} from 'motion/react';

/* ---------------- BorderTrail ---------------- */

export function BorderTrail({
  className = '',
  size = 60,
  transition,
  enabled = true,
}: {
  className?: string;
  size?: number;
  transition?: Transition;
  enabled?: boolean;
}) {
  if (!enabled) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] border border-transparent [mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)]">
      <motion.div
        className={`absolute aspect-square bg-[#ff7a3c] ${className}`}
        style={{
          width: size,
          offsetPath: `rect(0 auto auto 0 round ${size}px)`,
        }}
        animate={{ offsetDistance: ['0%', '100%'] }}
        transition={transition ?? { repeat: Infinity, duration: 6, ease: 'linear' }}
      />
    </div>
  );
}

/* ---------------- TextShimmer ---------------- */

export function TextShimmer({
  children,
  className = '',
  duration = 1.6,
  spread = 2,
  enabled = true,
}: {
  children: string;
  className?: string;
  duration?: number;
  spread?: number;
  enabled?: boolean;
}) {
  const dynamicSpread = useMemo(() => children.length * spread, [children, spread]);
  if (!enabled) return <span className={className}>{children}</span>;
  return (
    <motion.span
      className={`relative inline-block bg-[length:250%_100%,auto] bg-clip-text text-transparent [--base-color:#a8a29e] [--base-gradient-color:#f04e00] [background-repeat:no-repeat,padding-box] [--bg:linear-gradient(90deg,#0000_calc(50%-var(--spread)),var(--base-gradient-color),#0000_calc(50%+var(--spread)))] dark:[--base-color:#78716c] dark:[--base-gradient-color:#ff7a3c] ${className}`}
      initial={{ backgroundPosition: '100% center' }}
      animate={{ backgroundPosition: '0% center' }}
      transition={{ repeat: Infinity, duration, ease: 'linear' }}
      style={
        {
          '--spread': `${dynamicSpread}px`,
          backgroundImage: `var(--bg), linear-gradient(var(--base-color), var(--base-color))`,
        } as React.CSSProperties
      }
    >
      {children}
    </motion.span>
  );
}

/* ---------------- TextLoop ---------------- */

export function TextLoop({
  children,
  className = '',
  interval = 2.8,
  enabled = true,
}: {
  children: React.ReactNode[];
  className?: string;
  interval?: number;
  enabled?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const items = Children.toArray(children);
  useEffect(() => {
    if (!enabled || items.length < 2) return;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % items.length),
      interval * 1000,
    );
    return () => clearInterval(timer);
  }, [enabled, interval, items.length]);
  return (
    <span className={`relative inline-block whitespace-nowrap ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={enabled ? index : 0}
          className="inline-block"
          initial={{ y: 14, opacity: 0, filter: 'blur(4px)' }}
          animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
          exit={{ y: -14, opacity: 0, filter: 'blur(4px)' }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        >
          {items[enabled ? index : 0]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ---------------- Magnetic ---------------- */

export function Magnetic({
  children,
  intensity = 0.3,
  range = 80,
  enabled = true,
}: {
  children: React.ReactNode;
  intensity?: number;
  range?: number;
  enabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 180, damping: 14, mass: 0.25 });
  const springY = useSpring(y, { stiffness: 180, damping: 14, mass: 0.25 });

  useEffect(() => {
    if (!enabled) {
      x.set(0);
      y.set(0);
      return;
    }
    const onMove = (e: MouseEvent) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (hovered && dist <= range) {
        const scale = 1 - dist / range;
        x.set(dx * intensity * scale);
        y.set(dy * intensity * scale);
      } else {
        x.set(0);
        y.set(0);
      }
    };
    document.addEventListener('mousemove', onMove);
    return () => document.removeEventListener('mousemove', onMove);
  }, [enabled, hovered, intensity, range, x, y]);

  return (
    <motion.div
      ref={ref}
      className="shrink-0"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        x.set(0);
        y.set(0);
      }}
      style={{ x: springX, y: springY }}
    >
      {children}
    </motion.div>
  );
}

/* ---------------- Tilt ---------------- */

export function Tilt({
  children,
  className = '',
  rotationFactor = 6,
  enabled = true,
}: {
  children: React.ReactNode;
  className?: string;
  rotationFactor?: number;
  enabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const xSpring = useSpring(x, { stiffness: 220, damping: 22 });
  const ySpring = useSpring(y, { stiffness: 220, damping: 22 });
  const rotateX = useTransform(ySpring, [-0.5, 0.5], [-rotationFactor, rotationFactor]);
  const rotateY = useTransform(xSpring, [-0.5, 0.5], [rotationFactor, -rotationFactor]);
  const transform = useMotionTemplate`perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ transformStyle: 'preserve-3d', transform: enabled ? transform : undefined }}
      onMouseMove={(e) => {
        if (!enabled || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        x.set((e.clientX - rect.left) / rect.width - 0.5);
        y.set((e.clientY - rect.top) / rect.height - 0.5);
      }}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/* ---------------- AnimatedGroup (blur-slide preset) ---------------- */

export function AnimatedGroup({
  children,
  className = '',
  enabled = true,
}: {
  children: React.ReactNode;
  className?: string;
  enabled?: boolean;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: enabled ? 0.05 : 0 } },
      }}
    >
      {Children.map(children, (child) => (
        <motion.div
          variants={{
            hidden: enabled
              ? { opacity: 0, y: 14, filter: 'blur(6px)' }
              : { opacity: 1, y: 0 },
            visible: {
              opacity: 1,
              y: 0,
              filter: 'blur(0px)',
              transition: { type: 'spring', stiffness: 300, damping: 28 },
            },
          }}
        >
          {child}
        </motion.div>
      ))}
    </motion.div>
  );
}
