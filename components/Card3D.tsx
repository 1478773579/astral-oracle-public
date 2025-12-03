import React, { useState, useRef, useCallback } from 'react';
import { TarotCard, Language } from '../types';
import { TRANSLATIONS } from '../constants';

interface Card3DProps {
  card?: TarotCard;
  isFlipped: boolean;
  onClick?: () => void;
  index: number;
  isSelected?: boolean;
  customStyle?: React.CSSProperties;
  language?: Language;
}

const Card3D: React.FC<Card3DProps> = ({ 
  card, 
  isFlipped, 
  onClick, 
  index, 
  isSelected = false, 
  customStyle = {},
  language = 'EN'
}) => {
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });
  const cardRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[language];

  // Mouse move handler for 3D tilt and glare
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || isFlipped) return; // Only tilt back of card or if not flipped

    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -10; // Max -10 to 10 deg
    const rotateY = ((x - centerX) / centerX) * 10;

    setRotation({ x: rotateX, y: rotateY });
    setGlare({ 
      x: (x / rect.width) * 100, 
      y: (y / rect.height) * 100,
      opacity: 1
    });
  }, [isFlipped]);

  const handleMouseLeave = useCallback(() => {
    setRotation({ x: 0, y: 0 });
    setGlare(prev => ({ ...prev, opacity: 0 }));
  }, []);

  // Simple pattern for card back
  const cardBackPattern: React.CSSProperties = {
    backgroundImage: 'repeating-linear-gradient(45deg, #0f172a 25%, transparent 25%, transparent 75%, #0f172a 75%, #0f172a), repeating-linear-gradient(45deg, #0f172a 25%, #020617 25%, #020617 75%, #0f172a 75%, #0f172a)',
    backgroundPosition: '0 0, 10px 10px',
    backgroundSize: '20px 20px'
  };

  return (
    <div
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative w-40 h-64 md:w-56 md:h-80 cursor-pointer perspective-1000 transition-all duration-700 ease-in-out group`}
      style={{
        zIndex: isSelected ? 50 : 10,
        ...customStyle
      }}
    >
      <div
        ref={cardRef}
        className={`relative w-full h-full text-center transition-all duration-1000 transform-style-3d shadow-2xl rounded-xl ${
          isFlipped ? 'rotate-y-180' : ''
        }`}
        style={{
             transform: isFlipped 
                ? 'rotateY(180deg)' 
                : `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`
        }}
      >
        {/* Front of Card (The Back design initially visible) */}
        <div
          className="absolute w-full h-full backface-hidden rounded-xl border-2 border-amber-500/50 overflow-hidden flex flex-col items-center justify-center bg-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.1)] group-hover:shadow-[0_0_30px_rgba(245,158,11,0.6)] transition-shadow duration-300"
        >
            <div className="absolute inset-2 border border-amber-500/30 rounded-lg z-10"></div>
            <div className="absolute inset-4 border border-amber-500/10 rounded-sm z-10"></div>
            
            {/* Ornate Pattern */}
            <div className="w-full h-full opacity-60" style={cardBackPattern}></div>
            
            {/* Glare Effect */}
            <div 
                className="absolute inset-0 z-20 pointer-events-none mix-blend-overlay transition-opacity duration-300"
                style={{
                    background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.3) 0%, transparent 60%)`,
                    opacity: glare.opacity
                }}
            ></div>

            {/* Static Holographic Sheen */}
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-amber-100/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

            <div className="absolute inset-0 flex flex-col items-center justify-center z-30">
                 <div className="w-24 h-24 rounded-full border-2 border-amber-500/80 flex items-center justify-center bg-slate-900 shadow-inner mb-2">
                    <span className="text-5xl text-amber-500 drop-shadow-[0_0_10px_rgba(245,158,11,0.8)]">✦</span>
                 </div>
                 <span className="cinzel text-[10px] tracking-[0.4em] text-amber-500/50 uppercase mt-2 font-bold">{t.card_back_text}</span>
            </div>
        </div>

        {/* Back of Card (The Content, visible after flip) */}
        <div
          className="absolute w-full h-full backface-hidden rotate-y-180 rounded-xl overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 border-2 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.3)]"
        >
            {card ? (
                <>
                 {/* Image Placeholder */}
                  <div className={`h-3/5 w-full bg-cover bg-center relative ${card.isReversed ? 'rotate-180' : ''}`}>
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-slate-900/50 z-10"></div>
                      <img 
                        src={`https://picsum.photos/seed/${card.id + 200}/300/500`} 
                        alt={language === 'CN' ? card.name_cn : card.name} 
                        className="w-full h-full object-cover opacity-80 mix-blend-overlay filter contrast-125" 
                      />
                      {/* Mysterious Overlay */}
                      <div className="absolute inset-0 bg-amber-500/10 mix-blend-color-dodge"></div>

                      <div className="absolute inset-0 flex items-center justify-center z-0">
                         {/* Card Symbol */}
                         <div className="w-24 h-24 rounded-full border border-white/20 flex items-center justify-center bg-black/40 backdrop-blur-md shadow-lg">
                            <span className="text-5xl opacity-90 text-amber-100 drop-shadow-md">
                                {card.id < 10 ? '✨' : (card.id % 2 === 0 ? '☽' : '☼')}
                            </span>
                         </div>
                      </div>
                  </div>
                  
                  <div className="h-2/5 p-4 flex flex-col items-center justify-start pt-6 text-amber-100 relative z-20 bg-slate-900/95 border-t border-amber-500/30">
                    <h3 className="cinzel text-xl font-bold text-amber-400 mb-1 drop-shadow-sm">
                        {language === 'CN' ? card.name_cn : card.name}
                    </h3>
                    <p className="text-[10px] uppercase tracking-widest text-amber-200/50 mb-2 font-serif">
                        {language === 'CN' ? card.name : card.name_cn}
                    </p>
                    {card.isReversed && (
                      <span className="text-[10px] bg-red-950/80 px-2 py-0.5 rounded text-red-300 border border-red-500/30 animate-pulse shadow-red-900/50 shadow-sm">
                        {t.reversed}
                      </span>
                    )}
                    <div className="w-16 h-px bg-gradient-to-r from-transparent via-amber-500 to-transparent mt-4 opacity-70"></div>
                  </div>
                </>
            ) : (
                <div className="flex items-center justify-center h-full text-amber-500 animate-pulse">
                   <span className="cinzel text-xl">{t.manifesting}</span>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default Card3D;
