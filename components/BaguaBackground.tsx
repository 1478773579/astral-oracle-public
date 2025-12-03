
import React, { useEffect, useRef } from 'react';

const BaguaBackground: React.FC = () => {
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

    // Fuxi (Earlier Heaven) Sequence
    // 0 rad is Right (East). 
    // Sequence: ☵ Water (Right), ☶ Mtn (SE), ☷ Earth (Bottom), ☳ Thunder (SW), ☲ Fire (Left), ☱ Lake (NW), ☰ Heaven (Top), ☴ Wind (NE)
    // Wait, let's map angles correctly to standard display: Top is South (Heaven).
    // Angles in canvas: 0 = Right, -PI/2 = Top, PI/2 = Bottom, PI = Left.
    const trigrams = [
      { symbol: '☰', angle: -Math.PI / 2 }, // Heaven (Top)
      { symbol: '☴', angle: -Math.PI / 4 }, // Wind (Top Right)
      { symbol: '☵', angle: 0 },            // Water (Right)
      { symbol: '☶', angle: Math.PI / 4 },  // Mountain (Bottom Right)
      { symbol: '☷', angle: Math.PI / 2 },  // Earth (Bottom)
      { symbol: '☳', angle: 3 * Math.PI / 4 }, // Thunder (Bottom Left)
      { symbol: '☲', angle: Math.PI },      // Fire (Left)
      { symbol: '☱', angle: -3 * Math.PI / 4 } // Lake (Top Left)
    ];

    const particles: { x: number; y: number; text: string; alpha: number; speed: number; scale: number; rotation: number }[] = [];

    // Initialize ink splotch / character particles
    const decorationChars = ['☯', '☰', '☷', '⚋', '⚊', '⚡', '☁'];
    for (let i = 0; i < 50; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        text: decorationChars[Math.floor(Math.random() * decorationChars.length)],
        alpha: Math.random() * 0.2 + 0.05,
        speed: Math.random() * 0.3 + 0.1,
        scale: Math.random() * 30 + 10,
        rotation: Math.random() * Math.PI * 2
      });
    }

    let animationFrameId: number;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      
      // Background: Dark Stone / Ink Wash
      const gradient = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width);
      gradient.addColorStop(0, '#1c1917'); // Stone 900
      gradient.addColorStop(1, '#0c0a09'); // Stone 950
      
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Add noise/grain for paper texture effect
      // (Simplified: just some static dots)
      // ctx.save();
      // ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
      // for(let i=0; i<100; i++) {
      //    ctx.fillRect(Math.random()*width, Math.random()*height, 2, 2);
      // }
      // ctx.restore();

      const centerX = width / 2;
      const centerY = height / 2;
      const time = Date.now() * 0.0001;

      // === DRAW CENTRAL TAIJI (YIN YANG) ===
      const size = Math.min(width, height) * 0.15;
      
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(-time * 2); // Slow rotation

      // 1. Draw White Circle (Yang Base)
      ctx.beginPath();
      ctx.arc(0, 0, size, 0, Math.PI * 2);
      ctx.fillStyle = '#e5e5e5'; // Off-white
      ctx.fill();
      // Glow
      ctx.shadowBlur = 30;
      ctx.shadowColor = 'rgba(255, 255, 255, 0.1)';

      // 2. Draw Black Semi-Circle (Yin Half) -> Right side
      ctx.beginPath();
      ctx.arc(0, 0, size, -Math.PI / 2, Math.PI / 2);
      ctx.fillStyle = '#171717'; // Soft Black
      ctx.fill();

      // 3. Draw Black Circle at Top (Head of Yin moving into Yang?) 
      // Standard Taiji: White left, Black right. Top circle is Black (Yin in Yang), Bottom is White (Yang in Yin).
      // Let's align: White is Yang (Left/Top?), Black is Yin (Right/Bottom?).
      // Construction:
      // Circle at (0, -size/2) Radius size/2 matches color of LEFT side?
      // Let's assume Left is White. Then Top circle should be White to extend Left.
      // And Bottom circle should be Black to extend Right.
      
      // Let's do: Left = White, Right = Black.
      // Top Circle (0, -size/2): White.
      // Bottom Circle (0, size/2): Black.
      
      ctx.beginPath();
      ctx.arc(0, -size/2, size/2, 0, Math.PI*2);
      ctx.fillStyle = '#e5e5e5'; // White
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, size/2, size/2, 0, Math.PI*2);
      ctx.fillStyle = '#171717'; // Black
      ctx.fill();

      // 4. Eyes (Dots)
      // Top Dot (Black eye in White head)
      ctx.beginPath();
      ctx.arc(0, -size/2, size/6, 0, Math.PI*2);
      ctx.fillStyle = '#171717';
      ctx.fill();

      // Bottom Dot (White eye in Black head)
      ctx.beginPath();
      ctx.arc(0, size/2, size/6, 0, Math.PI*2);
      ctx.fillStyle = '#e5e5e5';
      ctx.fill();

      ctx.restore();

      // === DRAW TRIGRAMS ===
      const radius = size * 1.8;
      
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(time); // Rotate ring slowly opposite direction

      // Ring
      ctx.beginPath();
      ctx.arc(0, 0, radius + 40, 0, Math.PI*2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `${Math.min(width, height) * 0.08}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'; // White text

      trigrams.forEach((t) => {
        ctx.save();
        // Position
        const x = Math.cos(t.angle) * radius;
        const y = Math.sin(t.angle) * radius;
        ctx.translate(x, y);
        
        // Rotate symbol to face center? Or keep upright?
        // Traditionally, bottom faces center.
        ctx.rotate(t.angle + Math.PI/2); 
        
        ctx.fillText(t.symbol, 0, 0);
        ctx.restore();
      });

      ctx.restore();

      // === DRAW PARTICLES (Ink Drops / Smoke) ===
      particles.forEach((p) => {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.font = `${p.scale}px serif`;
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`; // White mist
        ctx.fillText(p.text, 0, 0);
        ctx.restore();

        // Float up
        p.y -= p.speed;
        p.rotation += 0.002;
        p.alpha -= 0.0005; // Fade out slowly

        if (p.y < -50 || p.alpha <= 0) {
          p.y = height + 50;
          p.x = Math.random() * width;
          p.alpha = Math.random() * 0.2 + 0.05;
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

export default BaguaBackground;
