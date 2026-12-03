import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getRandomEncouragement, Encouragement } from '@/data/encouragements';

interface EncouragementToastProps {
  trigger: { type: 'subtask' | 'maintask'; id: number } | null;
  streak?: number;
  onComplete?: () => void;
}

export const EncouragementToast = ({ trigger, streak, onComplete }: EncouragementToastProps) => {
  const [showToast, setShowToast] = useState(false);
  const [currentEncouragement, setCurrentEncouragement] = useState<Encouragement | null>(null);
  const [streakEncouragement, setStreakEncouragement] = useState<Encouragement | null>(null);
  const lastIdRef = useRef<number | null>(null);

  // Handle new triggers
  useEffect(() => {
    if (!trigger) return;
    if (trigger.id === lastIdRef.current) return;
    
    lastIdRef.current = trigger.id;
    
    // Set encouragement and show toast
    const encouragement = getRandomEncouragement(trigger.type, streak);
    setCurrentEncouragement(encouragement);
    setShowToast(true);
  }, [trigger, streak]);

  // Auto-hide timer - separate effect to avoid cleanup issues
  useEffect(() => {
    if (!showToast) return;

    const timer = window.setTimeout(() => {
      setShowToast(false);
      setCurrentEncouragement(null);
      onComplete?.();
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [showToast, onComplete]);

  // Handle streak encouragement
  useEffect(() => {
    if (!showToast || !streak || streak <= 1) return;
    if (!(streak === 3 || streak === 7 || streak === 14 || streak === 30)) return;

    const timer = window.setTimeout(() => {
      const streakMsg = getRandomEncouragement('streak', streak);
      setStreakEncouragement(streakMsg);
      
      window.setTimeout(() => {
        setStreakEncouragement(null);
      }, 3000);
    }, 2700);

    return () => window.clearTimeout(timer);
  }, [showToast, streak]);

  return (
    <>
      {/* Main encouragement */}
      <AnimatePresence>
        {showToast && currentEncouragement && (
          <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
            <motion.div
              key={`toast-${trigger?.id}`}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.1, opacity: 0 }}
              transition={{ 
                duration: 0.3,
                ease: [0.34, 1.56, 0.64, 1]
              }}
              className="bg-card/95 backdrop-blur-sm rounded-2xl px-8 py-5 shadow-xl border border-border"
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl">{currentEncouragement.emoji}</span>
                <span className="text-lg font-semibold text-foreground">
                  {currentEncouragement.message}
                </span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Streak encouragement */}
      <AnimatePresence>
        {streakEncouragement && (
          <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.1, opacity: 0 }}
              transition={{ 
                duration: 0.3,
                ease: [0.34, 1.56, 0.64, 1]
              }}
              className="bg-primary/95 backdrop-blur-sm rounded-2xl px-8 py-5 shadow-xl border border-primary-foreground/20"
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl">{streakEncouragement.emoji}</span>
                <span className="text-lg font-semibold text-primary-foreground">
                  {streakEncouragement.message}
                </span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
