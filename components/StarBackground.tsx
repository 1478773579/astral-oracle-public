import React, { useEffect, useRef } from 'react';

const StarBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const stars: { x: number; y: number; radius: number; alpha: number; speed: number; color: string }[] = [];
    const numStars = 200;
    const colors = ['#ffffff', '#fcd34d', '#c084fc', '#60a5fa']; // White, Gold, Purple, Blue

    for (let i = 0; i < numStars; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.8,
        alpha: Math.random(),
        speed: Math.random() * 0.08 + 0.02,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }

    let animationFrameId: number;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      // Deep space gradient
      const gradient = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width);
      gradient.addColorStop(0, '#0f172a'); // Slate 900 center
      gradient.addColorStop(1, '#020617'); // Slate 950 edges
      
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Draw faint nebula-like clouds (circles with low opacity)
      ctx.beginPath();
      ctx.arc(width * 0.2, height * 0.3, 300, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(88, 28, 135, 0.05)'; // Purple
      ctx.fill();
      
      ctx.beginPath();
      ctx.arc(width * 0.8, height * 0.7, 400, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(30, 58, 138, 0.05)'; // Blue
      ctx.fill();

      stars.forEach((star) => {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = star.color;
        ctx.globalAlpha = star.alpha;
        ctx.fill();
        ctx.globalAlpha = 1.0;

        // Twinkle
        star.alpha += star.speed * (Math.random() > 0.5 ? 1 : -1);
        if (star.alpha < 0.2) star.alpha = 0.2;
        if (star.alpha > 0.9) star.alpha = 0.9;

        // Movement
        star.y -= star.speed;
        if (star.y < 0) {
          star.y = height;
          star.x = Math.random() * width;
        }
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed top-0 left-0 w-full h-full -z-10" />;
};

export default StarBackground;