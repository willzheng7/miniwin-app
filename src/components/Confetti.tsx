import { useEffect } from 'react';
import confetti from 'canvas-confetti';

interface ConfettiProps {
  active: boolean;
  intensity?: 'light' | 'normal' | 'heavy';
  onComplete?: () => void;
}

// Color palettes for different intensities
const lightColors = ['#ffd93d', '#ff9f43', '#ffb8b8']; // Warm, soft colors
const normalColors = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#a66dd4', '#ff9f43'];
const heavyColors = ['#ffd700', '#ff6b6b', '#ff9f43', '#a66dd4', '#4d96ff', '#6bcb77'];

export const Confetti = ({ active, intensity = 'normal', onComplete }: ConfettiProps) => {
  useEffect(() => {
    if (!active) return;

    const timers: ReturnType<typeof setTimeout>[] = [];

    if (intensity === 'light') {
      // Light effect: symmetric dual burst from both sides
      // Left side launch
      confetti({
        particleCount: 18,
        angle: 60,
        spread: 40,
        origin: { x: 0, y: 0.7 },
        colors: lightColors,
        ticks: 80,
        gravity: 1.2,
        startVelocity: 25,
      });

      // Right side launch (symmetric)
      confetti({
        particleCount: 18,
        angle: 120, // 120° = 180° - 60°, mirrored angle
        spread: 40,
        origin: { x: 1, y: 0.7 },
        colors: lightColors,
        ticks: 80,
        gravity: 1.2,
        startVelocity: 25,
      });

      timers.push(setTimeout(() => {
        onComplete?.();
      }, 1200));
    } else if (intensity === 'normal') {
      // Normal effect: dual side bursts + center
      confetti({
        particleCount: 50,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.6 },
        colors: normalColors,
      });

      confetti({
        particleCount: 50,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.6 },
        colors: normalColors,
      });

      timers.push(setTimeout(() => {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { x: 0.5, y: 0.5 },
          colors: normalColors,
        });
      }, 150));

      timers.push(setTimeout(() => {
        onComplete?.();
      }, 2000));
    } else if (intensity === 'heavy') {
      // Heavy effect: full celebration with stars
      confetti({
        particleCount: 80,
        angle: 60,
        spread: 70,
        origin: { x: 0, y: 0.6 },
        colors: heavyColors,
      });

      confetti({
        particleCount: 80,
        angle: 120,
        spread: 70,
        origin: { x: 1, y: 0.6 },
        colors: heavyColors,
      });

      timers.push(setTimeout(() => {
        confetti({
          particleCount: 120,
          spread: 100,
          origin: { x: 0.5, y: 0.5 },
          colors: heavyColors,
        });
      }, 150));

      timers.push(setTimeout(() => {
        confetti({
          shapes: ['star'],
          particleCount: 50,
          spread: 360,
          ticks: 120,
          gravity: 0.3,
          decay: 0.94,
          startVelocity: 25,
          origin: { x: 0.5, y: 0.5 },
          colors: ['#ffd700', '#ff9f43', '#ff6b6b'],
        });
      }, 300));

      timers.push(setTimeout(() => {
        onComplete?.();
      }, 2500));
    }

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [active, intensity, onComplete]);

  return null;
};
