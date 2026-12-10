import React, { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';

interface LegoSuccessAnimationProps {
  message?: string;
  onComplete?: () => void;
}

/** Brief success confirmation after sign in / sign up: a check mark that pops in, then continues. */
export const LegoSuccessAnimation: React.FC<LegoSuccessAnimationProps> = ({
  message = 'Success! Welcome to ProjectX.',
  onComplete,
}) => {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const timer = setTimeout(() => onComplete?.(), 1400);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
      <motion.div
        initial={reduceMotion ? false : { scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 20 }}
        className="w-16 h-16 rounded-full bg-emerald-600 text-white flex items-center justify-center mb-4"
      >
        <Check className="w-8 h-8" strokeWidth={3} />
      </motion.div>

      <h3 className="text-xl font-semibold text-soil-900">{message}</h3>
      <p className="text-sm text-soil-500 mt-1">Taking you in…</p>
    </div>
  );
};
