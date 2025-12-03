
import React, { useMemo } from 'react';

interface Coin3DProps {
  isHeads: boolean; // Heads (Yang) or Tails (Yin)
  isTossing: boolean;
  delay?: number;
}

const Coin3D: React.FC<Coin3DProps> = ({ isHeads, isTossing, delay = 0 }) => {
  // Generate a unique ID for animation keyframes to allow random wobble per coin
  const animId = useMemo(() => Math.random().toString(36).substr(2, 9), []);

  // Randomize rotation in the air for realism
  const randomWobbleX = useMemo(() => 1000 + Math.random() * 1000, []);
  const randomWobbleY = useMemo(() => 1000 + Math.random() * 1000, []);
  
  // Song Dynasty Coin Style - "Da Guan Tong Bao" (大观通宝) - Emperor Huizong's Slender Gold script
  const coinTexture = "repeating-linear-gradient(45deg, rgba(0,0,0,0.1) 0px, rgba(0,0,0,0.1) 2px, transparent 2px, transparent 4px)";
  
  // Cutout the square hole using clip-path
  // Outer box (0,0 to 100,100) -> Inner hole (35,35 to 65,65) in reverse winding
  const holePath = "polygon(0% 0%, 0% 100%, 100% 100%, 100% 0%, 0% 0%, 34% 34%, 66% 34%, 66% 66%, 34% 66%, 34% 34%)";

  return (
    <div className="relative w-32 h-32 perspective-1000 group">
      <style>{`
        @keyframes toss_${animId} {
          0% {
            transform: translateY(0) scale(1) rotateX(${isHeads ? 0 : 180}deg) rotateY(0deg);
            filter: drop-shadow(0 10px 10px rgba(0,0,0,0.5));
          }
          40% {
            transform: translateY(-250px) scale(1.4) rotateX(${randomWobbleX}deg) rotateY(${randomWobbleY}deg);
            filter: drop-shadow(0 100px 20px rgba(0,0,0,0.1));
          }
          70% {
             transform: translateY(0) scale(1) rotateX(${isHeads ? 360 * 4 : 360 * 4 + 180}deg) rotateY(0deg);
             filter: drop-shadow(0 10px 10px rgba(0,0,0,0.5));
          }
          85% {
             transform: translateY(-20px) scale(1) rotateX(${isHeads ? 360 * 4 : 360 * 4 + 180}deg) rotateY(0deg);
          }
          100% {
            transform: translateY(0) scale(1) rotateX(${isHeads ? 360 * 4 : 360 * 4 + 180}deg) rotateY(0deg);
            filter: drop-shadow(0 5px 5px rgba(0,0,0,0.8));
          }
        }
      `}</style>

      <div 
        className="w-full h-full relative transform-style-3d duration-1000 ease-out"
        style={{
          animation: isTossing ? `toss_${animId} 1.8s ease-in-out forwards` : 'none',
          animationDelay: `${delay}ms`,
          transform: !isTossing ? `rotateX(${isHeads ? 0 : 180}deg)` : undefined
        }}
      >
        {/* === EDGE/THICKNESS LAYER === */}
        {/* Simulate thickness by stacking rounded divs slightly offset on Z axis */}
        {[1, 2, 3, 4].map(i => (
            <div key={i} 
                className="absolute inset-0 rounded-full bg-[#3e2723]" 
                style={{ 
                    clipPath: holePath,
                    transform: `translateZ(-${i}px)` 
                }}
            ></div>
        ))}
        {[1, 2, 3, 4].map(i => (
            <div key={i} 
                className="absolute inset-0 rounded-full bg-[#3e2723]" 
                style={{ 
                    clipPath: holePath,
                    transform: `translateZ(${i}px)` 
                }}
            ></div>
        ))}

        {/* === HEADS (YANG) === */}
        {/* Song Dynasty: "Da Guan Tong Bao" */}
        <div 
            className="absolute inset-0 backface-hidden rounded-full"
            style={{ 
                clipPath: holePath,
                background: 'radial-gradient(circle at 30% 30%, #a1887f, #5d4037, #3e2723)', // Oxidized Bronze
                transform: 'translateZ(5px)'
            }}
        >
             {/* Texture */}
             <div className="absolute inset-0 opacity-40 mix-blend-multiply" style={{ backgroundImage: coinTexture }}></div>
             
             {/* Inner/Outer Rims */}
             <div className="absolute inset-1 rounded-full border-4 border-[#4e342e] opacity-80 shadow-inner"></div>
             <div className="absolute inset-[30%] border-2 border-[#4e342e] opacity-80"></div>

             {/* Characters - Top, Bottom, Right, Left */}
             {/* Using a font that approximates Kaishu/Kaiti */}
             <div className="absolute inset-0 flex flex-col items-center justify-between py-4 pointer-events-none">
                 <span className="text-[#2d1b16] font-serif font-bold text-2xl drop-shadow-[0_1px_1px_rgba(255,255,255,0.2)]" style={{ fontFamily: '"Kaiti SC", "STKaiti", serif' }}>大</span>
                 <span className="text-[#2d1b16] font-serif font-bold text-2xl drop-shadow-[0_1px_1px_rgba(255,255,255,0.2)]" style={{ fontFamily: '"Kaiti SC", "STKaiti", serif' }}>观</span>
             </div>
             <div className="absolute inset-0 flex flex-row items-center justify-between px-4 pointer-events-none">
                 <span className="text-[#2d1b16] font-serif font-bold text-2xl drop-shadow-[0_1px_1px_rgba(255,255,255,0.2)]" style={{ fontFamily: '"Kaiti SC", "STKaiti", serif' }}>宝</span>
                 <span className="text-[#2d1b16] font-serif font-bold text-2xl drop-shadow-[0_1px_1px_rgba(255,255,255,0.2)]" style={{ fontFamily: '"Kaiti SC", "STKaiti", serif' }}>通</span>
             </div>

             {/* Highlight Shine */}
             <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none"></div>
        </div>

        {/* === TAILS (YIN) === */}
        {/* Blank/Texture for Song Coins (or minimal marks) */}
        <div 
            className="absolute inset-0 backface-hidden rounded-full rotate-y-180"
            style={{ 
                clipPath: holePath,
                background: 'radial-gradient(circle at 30% 30%, #a1887f, #5d4037, #2d1b16)',
                transform: 'rotateY(180deg) translateZ(5px)'
            }}
        >
            {/* Texture */}
             <div className="absolute inset-0 opacity-50 mix-blend-multiply" style={{ backgroundImage: coinTexture }}></div>
             
             {/* Rims */}
             <div className="absolute inset-1 rounded-full border-4 border-[#3e2723] opacity-90 shadow-inner"></div>
             <div className="absolute inset-[30%] border-2 border-[#3e2723] opacity-90"></div>

             {/* Subtle patina spots */}
             <div className="absolute top-1/4 left-1/4 w-8 h-8 bg-[#2e7d32] opacity-20 blur-md rounded-full mix-blend-overlay"></div>
             <div className="absolute bottom-1/3 right-1/4 w-6 h-6 bg-[#2e7d32] opacity-20 blur-md rounded-full mix-blend-overlay"></div>
        </div>
      </div>
    </div>
  );
};

export default Coin3D;
