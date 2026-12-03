import { useEffect, useState } from 'react';

interface PointsPopupProps {
  points: { amount: number; id: number } | null;
  onComplete: () => void;
}

export const PointsPopup = ({ points, onComplete }: PointsPopupProps) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (points) {
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        onComplete();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [points, onComplete]);

  if (!visible || !points) return null;

  return (
    <div className="fixed top-24 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
      <div className="animate-fade-in px-4 py-2 bg-gradient-to-r from-primary to-primary/80 text-primary-foreground rounded-full shadow-lg">
        <span className="text-lg font-bold">+{points.amount} ✨</span>
      </div>
    </div>
  );
};
