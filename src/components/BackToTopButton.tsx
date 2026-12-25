import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { SMOOTH_EASE } from './motion';

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 280);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={scrollToTop}
          aria-label="Kembali ke atas"
          title="Kembali ke atas"
          initial={{ opacity: 0, y: 16, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.9 }}
          transition={{ duration: 0.2, ease: SMOOTH_EASE }}
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.94 }}
          className="no-print fixed bottom-20 lg:bottom-6 right-5 z-40 w-11 h-11 rounded-full bg-light-primary text-light-on-primary border border-gold-accent/60 shadow-lg flex items-center justify-center hover:bg-light-primary-container transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
            keyboard_arrow_up
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
