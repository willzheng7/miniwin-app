import { useEffect, useRef, useState } from 'react';

interface FireworksProps {
  active: boolean;
  onComplete?: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  size: number;
}

interface Firework {
  x: number;
  y: number;
  targetY: number;
  speed: number;
  color: string;
  exploded: boolean;
  particles: Particle[];
}

const colors = [
  'hsl(340, 82%, 65%)',
  'hsl(45, 93%, 58%)',
  'hsl(200, 85%, 60%)',
  'hsl(145, 63%, 50%)',
  'hsl(280, 67%, 60%)',
  'hsl(25, 95%, 60%)',
];

export const Fireworks = ({ active, onComplete }: FireworksProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!active) return;

    setIsRunning(true);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const fireworks: Firework[] = [];
    let animationId: number;
    let startTime = Date.now();

    const createFirework = () => {
      const color = colors[Math.floor(Math.random() * colors.length)];
      fireworks.push({
        x: Math.random() * canvas.width,
        y: canvas.height,
        targetY: Math.random() * (canvas.height * 0.5) + 50,
        speed: 8 + Math.random() * 4,
        color,
        exploded: false,
        particles: [],
      });
    };

    const explode = (firework: Firework) => {
      firework.exploded = true;
      const particleCount = 60 + Math.floor(Math.random() * 30);
      for (let i = 0; i < particleCount; i++) {
        const angle = (Math.PI * 2 * i) / particleCount;
        const speed = 2 + Math.random() * 4;
        firework.particles.push({
          x: firework.x,
          y: firework.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: firework.color,
          alpha: 1,
          size: 2 + Math.random() * 2,
        });
      }
    };

    const animate = () => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Create new fireworks periodically
      if (Date.now() - startTime < 2500 && Math.random() < 0.08) {
        createFirework();
      }

      // Update and draw fireworks
      for (let i = fireworks.length - 1; i >= 0; i--) {
        const fw = fireworks[i];

        if (!fw.exploded) {
          fw.y -= fw.speed;
          
          // Draw trail
          ctx.beginPath();
          ctx.arc(fw.x, fw.y, 3, 0, Math.PI * 2);
          ctx.fillStyle = fw.color;
          ctx.fill();

          if (fw.y <= fw.targetY) {
            explode(fw);
          }
        } else {
          // Update particles
          for (let j = fw.particles.length - 1; j >= 0; j--) {
            const p = fw.particles[j];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.05; // gravity
            p.alpha -= 0.015;

            if (p.alpha <= 0) {
              fw.particles.splice(j, 1);
            } else {
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.fillStyle = p.color.replace(')', `, ${p.alpha})`).replace('hsl', 'hsla');
              ctx.fill();
            }
          }

          if (fw.particles.length === 0) {
            fireworks.splice(i, 1);
          }
        }
      }

      // End condition
      if (Date.now() - startTime > 4000 && fireworks.length === 0) {
        setIsRunning(false);
        onComplete?.();
        return;
      }

      animationId = requestAnimationFrame(animate);
    };

    // Create initial fireworks
    for (let i = 0; i < 3; i++) {
      setTimeout(createFirework, i * 200);
    }

    animate();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [active, onComplete]);

  if (!active && !isRunning) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-50"
      style={{ background: isRunning ? 'rgba(0, 0, 0, 0.3)' : 'transparent' }}
    />
  );
};
