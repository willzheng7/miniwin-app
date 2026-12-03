import { useEffect, useState, useRef } from 'react';
import { ACHIEVEMENTS } from '@/types/gamification';
import { useSoundContext } from '@/contexts/SoundContext';

interface AchievementToastProps {
  achievementIds: string[];
  onComplete: () => void;
}

export const AchievementToast = ({ achievementIds, onComplete }: AchievementToastProps) => {
  const [visible, setVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const { play } = useSoundContext();
  const initialRenderRef = useRef(true);

  useEffect(() => {
    if (achievementIds.length > 0) {
      // Skip sound on initial render (page load)
      if (!initialRenderRef.current) {
        play('achievement');
      }
      initialRenderRef.current = false;
      setVisible(true);
      setCurrentIndex(0);
    }
  }, [achievementIds]);

  useEffect(() => {
    if (visible && currentIndex < achievementIds.length) {
      const timer = setTimeout(() => {
        if (currentIndex + 1 < achievementIds.length) {
          setCurrentIndex(prev => prev + 1);
        } else {
          setVisible(false);
          onComplete();
        }
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [visible, currentIndex, achievementIds.length, onComplete]);

  if (!visible || achievementIds.length === 0) return null;

  const achievement = ACHIEVEMENTS.find(a => a.id === achievementIds[currentIndex]);
  if (!achievement) return null;

  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
      <div className="animate-scale-in flex items-center gap-3 px-5 py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-2xl shadow-xl">
        <span className="text-3xl">{achievement.icon}</span>
        <div>
          <p className="text-xs font-medium opacity-90">成就解锁！</p>
          <p className="text-lg font-bold">{achievement.name}</p>
        </div>
      </div>
    </div>
  );
};
