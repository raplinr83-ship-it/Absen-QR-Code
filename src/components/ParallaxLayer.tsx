import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { ReactNode, useEffect, useRef } from 'react';

interface ParallaxLayerProps {
  children: ReactNode;
  className?: string;
  offset?: number;
}

/**
 * Scroll-linked vertical parallax wrapper.
 * Moves subtly along the Y axis relative to its container scroll position
 * and resets automatically on print or when reduced motion is preferred.
 */
export function ParallaxLayer({ children, className = '', offset = 24 }: ParallaxLayerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    mass: 0.3,
  });

  const y = useTransform(smoothProgress, [0, 1], [offset, -offset]);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={ref}>
      <motion.div style={{ y }} className={`parallax-layer will-change-transform ${className}`}>
        {children}
      </motion.div>
    </div>
  );
}

interface ParallaxBackdropProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  pointerStrength?: number;
  scrollStrength?: number;
}

/**
 * Full-bleed background image with dual-depth parallax:
 * gentle mouse-pointer tilt on desktop fine-pointer devices plus scroll drift.
 */
export function ParallaxBackdrop({
  src,
  alt,
  className = '',
  imgClassName = 'object-center',
  pointerStrength = 16,
  scrollStrength = 32,
}: ParallaxBackdropProps) {
  const prefersReduced = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, { stiffness: 90, damping: 24, mass: 0.6 });
  const smoothY = useSpring(pointerY, { stiffness: 90, damping: 24, mass: 0.6 });

  const { scrollY } = useScroll();
  const scrollYOffset = useTransform(scrollY, [0, 800], [0, scrollStrength]);
  const combinedY = useTransform([smoothY, scrollYOffset], ([py, sy]: number[]) => py + sy);

  useEffect(() => {
    if (prefersReduced) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const handleMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      pointerX.set(-nx * pointerStrength);
      pointerY.set(-ny * pointerStrength);
    };

    const handleMouseLeave = () => {
      pointerX.set(0);
      pointerY.set(0);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [prefersReduced, pointerStrength, pointerX, pointerY]);

  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none select-none ${className}`}>
      <motion.img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        style={
          prefersReduced
            ? undefined
            : { x: smoothX, y: combinedY, scale: 1.08 }
        }
        className={`parallax-layer w-full h-full object-cover will-change-transform ${imgClassName}`}
      />
    </div>
  );
}

/**
 * Subtle scroll-linked progress hairline rendered along the bottom of the sticky header.
 */
export function ScrollProgressBar() {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="no-print absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-light-primary via-gold-accent to-light-primary pointer-events-none"
    />
  );
}
