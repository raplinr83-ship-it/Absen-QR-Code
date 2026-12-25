import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { SCROLL_REVEAL_EASE } from './motion';

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
}

export function ScrollReveal({
  children,
  className = '',
  delay = 0,
  duration = 0.95,
}: ScrollRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08, margin: '0px 0px -32px 0px' }}
      transition={{ duration, delay, ease: SCROLL_REVEAL_EASE }}
      className={`scroll-reveal-item ${className}`.trim()}
    >
      {children}
    </motion.div>
  );
}
