import { useEffect, useState, useRef } from 'react';
import { LEVELS } from '@/types/gamification';
import { useSoundContext } from '@/contexts/SoundContext';

interface LevelUpAnimationProps {
  level: number | null;
  onComplete: () => void;
}

export const LevelUpAnimation = ({ level, onComplete }: LevelUpAnimationProps) => {
  const [visible, setVisible] = useState(false);
  const { play } = useSoundContext();
  const initialRenderRef = useRef(true);

  useEffect(() => {
    if (level !== null) {
      // Skip sound on initial render (page load)
      if (!initialRenderRef.current) {
        play('level-up');
      }
      initialRenderRef.current = false;
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        onComplete();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [level, onComplete]);

  if (!visible || level === null) return null;

  const levelInfo = LEVELS.find(l => l.level === level);
  if (!levelInfo) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30 animate-fade-in" />

      {/* Content */}
      <div className="relative flex flex-col items-center animate-scale-in">
        {/* Glow effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-primary/50 to-amber-500/50 blur-3xl rounded-full scale-150" />

        {/* Icon */}
        <div className="relative text-8xl mb-4 animate-bounce">
          {levelInfo.icon}
        </div>

        {/* Text */}
        <div className="relative text-center">
          <p className="text-2xl font-bold text-white drop-shadow-lg mb-2">
            🎉 升级了！
          </p>
          <p className="text-4xl font-bold text-white drop-shadow-lg">
            Lv.{level} {levelInfo.name}
          </p>
        </div>
      </div>
    </div>
  );
};
