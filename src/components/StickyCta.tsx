import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { clarityEvent } from '../lib/tracking';
import { cn, primaryButtonClass } from '../lib/utils';

type StickyCtaProps = {
  onOpenQuiz: () => void;
  hidden?: boolean;
};

// Mobile-only bar that appears once the visitor scrolls past the hero,
// so the intake is always one tap away.
export function StickyCta({ onOpenQuiz, hidden = false }: StickyCtaProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.75);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && !hidden ? (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="fixed inset-x-0 bottom-0 z-[90] border-t border-white/10 bg-black/90 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 backdrop-blur-xl sm:hidden"
        >
          <button
            type="button"
            onClick={() => {
              clarityEvent('sticky_cta_geklikt');
              onOpenQuiz();
            }}
            className={cn(primaryButtonClass, 'w-full px-5 py-3.5 text-[11px] shadow-[0_0_30px_rgba(40,114,250,0.3)]')}
          >
            Start je gratis intake
          </button>
          <p className="mt-2 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
            14 dagen gratis · Niet goed, geld terug
          </p>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
