import type { Transition, Variants } from 'framer-motion';

export const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const SCROLL_REVEAL_EASE: [number, number, number, number] = [0.25, 0.46, 0.45, 0.94];

export const SMOOTH_SPRING: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.7,
};

export const FAST_TRANSITION: Transition = {
  duration: 0.2,
  ease: SMOOTH_EASE,
};

export const PAGE_TRANSITION: Transition = {
  duration: 0.24,
  ease: SMOOTH_EASE,
};

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: PAGE_TRANSITION },
  exit: { opacity: 0, y: -8, transition: { duration: 0.16, ease: SMOOTH_EASE } },
};

export const panelCollapseVariants: Variants = {
  initial: { opacity: 0, y: -8, scale: 0.99 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.22, ease: SMOOTH_EASE } },
  exit: { opacity: 0, y: -6, scale: 0.99, transition: { duration: 0.15, ease: SMOOTH_EASE } },
};

export const modalBackdropVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.18, ease: SMOOTH_EASE } },
  exit: { opacity: 0, transition: { duration: 0.14, ease: SMOOTH_EASE } },
};

export const modalDialogVariants: Variants = {
  initial: { opacity: 0, scale: 0.95, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.22, ease: SMOOTH_EASE } },
  exit: { opacity: 0, scale: 0.96, y: 6, transition: { duration: 0.15, ease: SMOOTH_EASE } },
};

export const scrollRevealVariants: Variants = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.95, ease: SCROLL_REVEAL_EASE },
  },
};
