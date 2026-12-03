import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface EdgeRibbonsProps {
  active: boolean;
  onComplete?: () => void;
}

interface Ribbon {
  id: number;
  color: string;
  edge: 'top' | 'bottom' | 'left' | 'right';
  position: number;
  delay: number;
}

const colors = [
  'hsl(var(--primary))',
  'hsl(340, 82%, 65%)',
  'hsl(45, 93%, 58%)',
  'hsl(145, 63%, 50%)',
  'hsl(280, 67%, 60%)',
  'hsl(25, 95%, 60%)',
];

const generateRibbons = (): Ribbon[] => {
  const ribbons: Ribbon[] = [];
  const edges: Array<'top' | 'bottom' | 'left' | 'right'> = ['top', 'bottom', 'left', 'right'];
  
  let id = 0;
  edges.forEach((edge) => {
    const count = edge === 'top' || edge === 'bottom' ? 8 : 6;
    for (let i = 0; i < count; i++) {
      ribbons.push({
        id: id++,
        color: colors[Math.floor(Math.random() * colors.length)],
        edge,
        position: (i + 0.5) * (100 / count),
        delay: Math.random() * 0.3,
      });
    }
  });
  
  return ribbons;
};

const getRibbonStyles = (ribbon: Ribbon) => {
  const baseStyles = {
    backgroundColor: ribbon.color,
    position: 'absolute' as const,
    borderRadius: '4px',
  };

  switch (ribbon.edge) {
    case 'top':
      return {
        ...baseStyles,
        top: 0,
        left: `${ribbon.position}%`,
        width: '6px',
        height: '60px',
        transform: 'translateX(-50%)',
      };
    case 'bottom':
      return {
        ...baseStyles,
        bottom: 0,
        left: `${ribbon.position}%`,
        width: '6px',
        height: '60px',
        transform: 'translateX(-50%)',
      };
    case 'left':
      return {
        ...baseStyles,
        left: 0,
        top: `${ribbon.position}%`,
        width: '60px',
        height: '6px',
        transform: 'translateY(-50%)',
      };
    case 'right':
      return {
        ...baseStyles,
        right: 0,
        top: `${ribbon.position}%`,
        width: '60px',
        height: '6px',
        transform: 'translateY(-50%)',
      };
  }
};

const getRibbonAnimation = (edge: 'top' | 'bottom' | 'left' | 'right') => {
  switch (edge) {
    case 'top':
      return {
        initial: { y: -80, opacity: 0, scale: 0.8 },
        animate: { y: 0, opacity: 1, scale: 1 },
        exit: { y: 40, opacity: 0, scale: 0.5 },
      };
    case 'bottom':
      return {
        initial: { y: 80, opacity: 0, scale: 0.8 },
        animate: { y: 0, opacity: 1, scale: 1 },
        exit: { y: -40, opacity: 0, scale: 0.5 },
      };
    case 'left':
      return {
        initial: { x: -80, opacity: 0, scale: 0.8 },
        animate: { x: 0, opacity: 1, scale: 1 },
        exit: { x: 40, opacity: 0, scale: 0.5 },
      };
    case 'right':
      return {
        initial: { x: 80, opacity: 0, scale: 0.8 },
        animate: { x: 0, opacity: 1, scale: 1 },
        exit: { x: -40, opacity: 0, scale: 0.5 },
      };
  }
};

export const EdgeRibbons = ({ active, onComplete }: EdgeRibbonsProps) => {
  const [ribbons, setRibbons] = useState<Ribbon[]>([]);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (active) {
      setRibbons(generateRibbons());
      setIsVisible(true);
      
      // Auto-hide after 1.2 seconds
      const timer = setTimeout(() => {
        setIsVisible(false);
      }, 1200);

      // Call onComplete after animation ends
      const completeTimer = setTimeout(() => {
        onComplete?.();
      }, 1800);

      return () => {
        clearTimeout(timer);
        clearTimeout(completeTimer);
      };
    }
  }, [active, onComplete]);

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      <AnimatePresence>
        {isVisible && ribbons.map((ribbon) => {
          const animation = getRibbonAnimation(ribbon.edge);
          return (
            <motion.div
              key={ribbon.id}
              style={getRibbonStyles(ribbon)}
              initial={animation.initial}
              animate={animation.animate}
              exit={animation.exit}
              transition={{
                type: 'spring',
                stiffness: 300,
                damping: 20,
                delay: ribbon.delay,
              }}
            />
          );
        })}
      </AnimatePresence>
    </div>
  );
};
