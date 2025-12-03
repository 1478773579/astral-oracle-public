
import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Sparkles, Moon, RotateCcw, Stars, Loader2, Send, ArrowRight, ArrowLeft, Scroll, AlertTriangle } from 'lucide-react';
import StarBackground from './components/StarBackground';
import BaguaBackground from './components/BaguaBackground';
import Card3D from './components/Card3D';
import Coin3D from './components/Coin3D';
import { ZODIAC_SIGNS, TAROT_DECK, TRANSLATIONS } from './constants';
import { AppState, ZodiacSign, TarotCard, ReadingResult, Language, DivinationMode, CoinFace, HexagramLine, SixYaoResult } from './types';
import { generateFortune, generateSixYaoFortune } from './services/deepseekService';

// --- Custom Icons ---

const YinYangIcon = ({ className, spin = false }: { className?: string, spin?: boolean }) => (
  <svg viewBox="0 0 100 100" className={`${className} ${spin ? 'animate-spin-slow' : ''}`} fill="none" xmlns="http://www.w3.org/2000/svg">
     <circle cx="50" cy="50" r="48" stroke="currentColor" strokeWidth="2" className="opacity-50"/>
     <path d="M50 2C76.5 2 98 23.5 98 50C98 76.5 76.5 98 50 98C23.5 98 2 76.5 2 50C2 23.5 23.5 2 50 2ZM50 2C36.75 2 26 12.75 26 26C26 39.25 36.75 50 50 50C63.25 50 74 60.75 74 74C74 87.25 63.25 98 50 98" fill="currentColor" fillOpacity="0.8"/>
     <circle cx="50" cy="26" r="6" fill="#0f172a" />
     <circle cx="50" cy="74" r="6" fill="currentColor" />
  </svg>
);

const BaguaIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);

// Tilt Component for 3D hover effects on generic elements
const TiltContainer: React.FC<{ children: React.ReactNode, className?: string, onClick?: () => void, style?: React.CSSProperties }> = ({ children, className, onClick, style }) => {
    const ref = useRef<HTMLDivElement>(null);
    const [transform, setTransform] = useState('');

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        
        const rotateX = ((y - centerY) / centerY) * -15; // -15 to 15 deg
        const rotateY = ((x - centerX) / centerX) * 15;

        setTransform(`perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.05)`);
    };

    const handleMouseLeave = () => {
        setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)');
    };

    return (
        <div 
            ref={ref}
            className={`transition-transform duration-200 ease-out transform-style-3d ${className}`}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            onClick={onClick}
            style={{ transform, ...style }}
        >
            {children}
        </div>
    );
};

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>('INTRO');
  const [language, setLanguage] = useState<Language>('CN'); // Default to CN for Six Yao context
  const [mode, setMode] = useState<DivinationMode>('TAROT');
  
  // Shared State
  const [userQuestion, setUserQuestion] = useState('');
  
  // Tarot State
  const [selectedSign, setSelectedSign] = useState<ZodiacSign | null>(null);
  const [shuffledIndices, setShuffledIndices] = useState<number[]>([]);
  const [selectedCards, setSelectedCards] = useState<TarotCard[]>([]);
  const [reading, setReading] = useState<ReadingResult | null>(null);
  const [isShuffling, setIsShuffling] = useState(false);

  // Six Yao State
  const [hexagramLines, setHexagramLines] = useState<HexagramLine[]>([]);
  const [currentCoins, setCurrentCoins] = useState<[CoinFace, CoinFace, CoinFace]>([0, 0, 0]);
  const [isTossing, setIsTossing] = useState(false);
  const [sixYaoResult, setSixYaoResult] = useState<SixYaoResult | null>(null);
  
  const t = TRANSLATIONS[language];

  // Helper for conditional styling
  const isSixYao = mode === 'SIX_YAO';
  const accentColor = isSixYao ? 'text-stone-200' : 'text-amber-400';
  const glowColor = isSixYao ? 'shadow-stone-500/50' : 'shadow-amber-500/50';
  const borderColor = isSixYao ? 'border-stone-500/30' : 'border-amber-500/30';
  const btnBg = isSixYao ? 'bg-stone-800/80' : 'bg-amber-950/80';

  // Initialize ordered indices on mount
  useEffect(() => {
     setShuffledIndices(Array.from({ length: TAROT_DECK.length }, (_, i) => i));
  }, []);

  const handleStart = () => {
    if (mode === 'TAROT') {
        setAppState('ZODIAC_SELECT');
    } else {
        setAppState('QUESTION_INPUT'); // Six Yao skips zodiac, goes straight to question
    }
  };

  const handleSignSelect = (sign: ZodiacSign) => {
    setSelectedSign(sign);
    setTimeout(() => setAppState('QUESTION_INPUT'), 500);
  };

  const handleQuestionSubmit = () => {
     if (mode === 'TAROT') {
        setAppState('SHUFFLE');
     } else {
        setAppState('COIN_TOSS');
     }
  };

  const toggleLanguage = () => {
      setLanguage(prev => prev === 'EN' ? 'CN' : 'EN');
  };

  const toggleMode = (direction: 'left' | 'right') => {
      setMode(prev => prev === 'TAROT' ? 'SIX_YAO' : 'TAROT');
  };

  // --- Tarot Handlers ---

  const handleShuffleDeck = () => {
    if (isShuffling) return;
    setIsShuffling(true);
    setTimeout(() => {
        const indices = Array.from({ length: TAROT_DECK.length }, (_, i) => i);
        for (let i = indices.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [indices[i], indices[j]] = [indices[j], indices[i]];
        }
        setShuffledIndices(indices);
        setIsShuffling(false);
        setAppState('DRAW');
    }, 1500);
  };

  const handleCardDraw = (index: number) => {
    if (selectedCards.length >= 3) return;
    const realCardId = shuffledIndices[index];
    const baseCard = TAROT_DECK.find(c => c.id === realCardId);
    
    if (baseCard && !selectedCards.find(c => c.id === baseCard.id)) {
        const newCard = { ...baseCard, isReversed: Math.random() > 0.8 };
        const newSelected = [...selectedCards, newCard];
        setSelectedCards(newSelected);

        if (newSelected.length === 3) {
             setTimeout(() => {
                setAppState('READING_GENERATION');
                console.log("Calling generateFortune...");
                console.log("selectedSign:", selectedSign);
                console.log("userQuestion:", userQuestion);
                console.log("selectedCards:", newSelected);
                
                // 如果没有选择星座，使用第一个星座作为默认值
                const signToUse = selectedSign || ZODIAC_SIGNS[0];
                
                generateFortune(signToUse, userQuestion, newSelected[0], newSelected[1], newSelected[2], language)
                  .then(result => {
                    console.log("generateFortune returned:", result);
                    console.log("past interpretation:", result.past.interpretation);
                    console.log("present interpretation:", result.present.interpretation);
                    console.log("future interpretation:", result.future.interpretation);
                    setReading(result);
                    setAppState('RESULT');
                  })
                  .catch(error => {
                    console.error("Error in generateFortune:", error);
                    setAppState('ERROR');
                  });
            }, 1000);
        }
    }
  };

  // --- Six Yao Handlers ---

  const handleCoinToss = () => {
      if (isTossing || hexagramLines.length >= 6) return;

      setIsTossing(true);

      // Animation duration needs to match CSS animation in Coin3D (1.8s)
      setTimeout(() => {
          // 0 = Tails (2), 1 = Heads (3)
          const c1 = Math.random() > 0.5 ? 1 : 0;
          const c2 = Math.random() > 0.5 ? 1 : 0;
          const c3 = Math.random() > 0.5 ? 1 : 0;
          
          setCurrentCoins([c1, c2, c3]);

          // Calculate Line Value
          // Tails = 2, Heads = 3
          // Sum: 6 (Old Yin), 7 (Young Yang), 8 (Young Yin), 9 (Old Yang)
          const val1 = c1 === 1 ? 3 : 2;
          const val2 = c2 === 1 ? 3 : 2;
          const val3 = c3 === 1 ? 3 : 2;
          const sum = (val1 + val2 + val3) as 6 | 7 | 8 | 9;

          const newLine: HexagramLine = {
              value: sum,
              isChanging: sum === 6 || sum === 9,
              isYang: sum === 7 || sum === 9 // 7 and 9 are Yang (Odd numbers)
          };

          // Delay setting the line result slightly so it appears after coins land
          setHexagramLines(prev => [...prev, newLine]);
          setIsTossing(false);

          if (hexagramLines.length + 1 === 6) {
              setTimeout(() => {
                  setAppState('READING_GENERATION');
                  // Use the new lines including the one just generated
                  generateSixYaoFortune([...hexagramLines, newLine], userQuestion, language)
                    .then(res => {
                        setSixYaoResult(res);
                        setAppState('RESULT');
                    });
              }, 1500);
          }

      }, 1800); // Match CSS animation time
  };


  const resetApp = () => {
    setAppState('INTRO');
    setSelectedSign(null);
    setUserQuestion('');
    setSelectedCards([]);
    setShuffledIndices(Array.from({ length: TAROT_DECK.length }, (_, i) => i));
    setReading(null);
    setIsShuffling(false);
    
    // Six Yao Reset
    setHexagramLines([]);
    setSixYaoResult(null);
    setCurrentCoins([0,0,0]);
  };

  // --- Layout Helper ---
  const getCardStyle = (index: number): React.CSSProperties => {
      const realId = shuffledIndices[index];
      const isSelected = selectedCards.some(c => c.id === realId);
      if (appState === 'SHUFFLE') {
          const randomRot = Math.sin(index * 123) * 3;
          return {
              transform: `translate(-50%, -50%) rotate(${randomRot}deg) translateZ(${index * 0.1}px)`,
              left: '50%', top: '50%', zIndex: index
          };
      }
      if (appState === 'DRAW') {
          const totalCards = 22;
          const angleStep = 6; 
          const startAngle = -((totalCards * angleStep) / 2);
          const currentAngle = startAngle + (index * angleStep);
          if (isSelected) {
             const pickedIndex = selectedCards.findIndex(c => c.id === realId);
             const offsetX = (pickedIndex - 1) * 160;
             return {
                 transform: `translate(calc(-50% + ${offsetX}px), 180px) rotate(0deg) scale(1.1) translateZ(100px)`,
                 left: '50%', top: '40%', zIndex: 100 + pickedIndex
             };
          }
          return {
              transform: `translate(-50%, -50%) rotate(${currentAngle}deg) translateY(${Math.abs(currentAngle) * 3 + 20}px) translateZ(${index}px)`,
              left: '50%', top: '40%', transformOrigin: '50% 150%', zIndex: index
          };
      }
      return {}; 
  };

  // --- Renderers ---

  const renderDeckInteraction = () => {
      if (appState !== 'SHUFFLE' && appState !== 'DRAW') return null;
      return (
        <div className="w-full h-full flex flex-col items-center justify-center relative animate-fade-in">
             <div className="absolute top-24 z-20 text-center pointer-events-none w-full">
                {appState === 'SHUFFLE' && (
                    <h2 className="cinzel text-amber-200 text-2xl tracking-widest animate-pulse opacity-90 drop-shadow-md">
                         {t.fate_awaits_1} {t.fate_awaits_2}
                    </h2>
                )}
                {appState === 'DRAW' && (
                     <h2 className="cinzel text-amber-200 tracking-widest text-xl animate-fade-in drop-shadow-md">
                        {t.pick_cards} <span className="text-amber-500 font-bold ml-2">({selectedCards.length}/3)</span>
                     </h2>
                )}
             </div>
             <div className="relative w-full h-[600px] flex justify-center items-center perspective-1000">
                {[...Array(22)].map((_, i) => {
                    const realId = shuffledIndices[i];
                    const isPicked = selectedCards.some(c => c.id === realId);
                    return (
                        <div key={i} onClick={() => appState === 'DRAW' && handleCardDraw(i)} className={`absolute transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] transform-style-3d ${appState === 'DRAW' && !isPicked ? 'cursor-pointer hover:brightness-125' : ''}`} style={getCardStyle(i)}>
                            <div className={`${isShuffling ? 'animate-shuffle-fast' : ''} ${appState === 'DRAW' && !isPicked ? 'hover:-translate-y-4 transition-transform duration-200' : ''}`}>
                                <Card3D isFlipped={false} index={i} language={language} customStyle={{ width: '150px', height: '240px', boxShadow: isPicked ? '0 0 20px rgba(245, 158, 11, 0.4)' : '0 4px 15px rgba(0,0,0,0.5)', pointerEvents: 'none' }} />
                            </div>
                        </div>
                    );
                })}
             </div>
             <div className={`transition-opacity duration-500 mt-4 absolute bottom-24 ${appState === 'SHUFFLE' ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
                   <button onClick={handleShuffleDeck} disabled={isShuffling} className="relative group px-12 py-5 overflow-hidden rounded-full shadow-[0_0_20px_rgba(251,191,36,0.2)] hover:shadow-[0_0_30px_rgba(251,191,36,0.4)] transition-shadow">
                       <div className="absolute inset-0 bg-gradient-to-r from-amber-950/80 to-slate-900/80 border border-amber-500/40 group-hover:bg-amber-800/50 transition-colors backdrop-blur-md"></div>
                       <span className="relative z-10 cinzel text-amber-100 text-xl tracking-[0.2em] font-bold flex items-center gap-3 group-hover:text-white transition-colors">
                           {isShuffling ? <Loader2 className="animate-spin" /> : <Sparkles className="animate-pulse" />}
                           {t.shuffle_deck}
                       </span>
                   </button>
             </div>
        </div>
      );
  };

  const renderHexagramLine = (line: HexagramLine, index: number) => {
      const isYang = line.isYang;
      const isChanging = line.isChanging;
      // White/Silver bars for Black & White theme
      const barColor = 'bg-stone-200'; 
      const shadowClass = 'shadow-[0_0_8px_rgba(255,255,255,0.4)]';

      return (
          <div key={index} className="w-64 h-8 flex items-center justify-between gap-4 animate-fade-in-up">
              {/* Left Side: The Line */}
              <div className="flex-1 flex items-center justify-center relative">
                 {isYang ? (
                     // Solid Line (Yang)
                     <div className={`w-full h-4 ${barColor} rounded-sm ${shadowClass} ${isChanging ? 'animate-pulse' : ''}`}></div>
                 ) : (
                     // Broken Line (Yin)
                     <div className="w-full h-4 flex justify-between">
                         <div className={`w-[45%] h-full ${barColor} rounded-sm ${shadowClass} ${isChanging ? 'animate-pulse' : ''}`}></div>
                         <div className={`w-[45%] h-full ${barColor} rounded-sm ${shadowClass} ${isChanging ? 'animate-pulse' : ''}`}></div>
                     </div>
                 )}
                 {/* Changing indicator */}
                 {isChanging && (
                     <span className="absolute -right-8 text-stone-400 text-xs font-serif opacity-70">
                         {language === 'CN' ? '动' : 'Move'}
                     </span>
                 )}
              </div>
          </div>
      );
  };

  const renderCoinToss = () => {
      if (appState !== 'COIN_TOSS') return null;
      
      return (
          <div className="w-full flex flex-col items-center justify-center animate-fade-in py-10 min-h-[80vh]">
              {/* Hexagram Display Area */}
              <div className="mb-20 flex flex-col-reverse gap-3 min-h-[250px] justify-start bg-black/40 p-8 rounded-xl border border-white/10 backdrop-blur-sm shadow-inner transition-all">
                  {/* Placeholders for 6 lines */}
                  {Array.from({length: 6}).map((_, i) => {
                      if (i < hexagramLines.length) {
                          return renderHexagramLine(hexagramLines[i], i);
                      }
                      return (
                          <div key={i} className="w-64 h-8 border border-white/5 rounded opacity-20 bg-white/5"></div>
                      );
                  })}
              </div>
              
              <div className="h-8 mb-4">
                {hexagramLines.length < 6 && (
                    <h3 className="cinzel text-xl text-stone-300 tracking-widest animate-pulse">
                        {t.toss_count.replace('X', (hexagramLines.length + 1).toString())}
                    </h3>
                )}
              </div>

              {/* Coins Interaction Area - Needs height for Toss Animation */}
              <div className="flex gap-8 md:gap-12 mb-12 perspective-1000 h-[200px] items-end justify-center">
                  <Coin3D isHeads={currentCoins[0] === 1} isTossing={isTossing} delay={0} />
                  <Coin3D isHeads={currentCoins[1] === 1} isTossing={isTossing} delay={100} />
                  <Coin3D isHeads={currentCoins[2] === 1} isTossing={isTossing} delay={200} />
              </div>

              {hexagramLines.length < 6 ? (
                  <button 
                    onClick={handleCoinToss} 
                    disabled={isTossing}
                    className="relative group px-12 py-5 overflow-hidden rounded-full shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] transition-shadow z-20"
                  >
                        <div className="absolute inset-0 bg-gradient-to-r from-stone-800 to-black border border-white/20 group-hover:bg-stone-700/50 transition-colors backdrop-blur-md"></div>
                        <span className="relative z-10 cinzel text-stone-200 text-xl tracking-[0.2em] font-bold flex items-center gap-3">
                           {t.toss_coin}
                        </span>
                  </button>
              ) : (
                  <div className="cinzel text-stone-400 animate-pulse text-xl flex items-center gap-3">
                      <YinYangIcon className="w-6 h-6 animate-spin-slow text-stone-300" spin={true} />
                      {t.consulting_six_yao}
                  </div>
              )}
          </div>
      )
  };

  const renderSixYaoResult = () => {
      if (!sixYaoResult) return null;
      return (
        <div className="w-full max-w-4xl py-20 animate-fade-in flex flex-col items-center">
             
             {/* Final Hexagram Display */}
             <div className="bg-stone-900/90 border border-white/20 p-10 rounded-2xl shadow-[0_0_50px_rgba(255,255,255,0.05)] mb-12 flex flex-col items-center">
                 <div className="flex flex-col-reverse gap-2 mb-6">
                    {hexagramLines.map((line, i) => (
                        <div key={i} className="w-40 h-4 md:w-64 md:h-6 flex items-center justify-between">
                            {line.isYang ? (
                                <div className="w-full h-full bg-stone-200 rounded shadow-[0_0_10px_rgba(255,255,255,0.3)]"></div>
                            ) : (
                                <div className="w-full h-full flex justify-between">
                                    <div className="w-[45%] h-full bg-stone-200 rounded shadow-[0_0_10px_rgba(255,255,255,0.3)]"></div>
                                    <div className="w-[45%] h-full bg-stone-200 rounded shadow-[0_0_10px_rgba(255,255,255,0.3)]"></div>
                                </div>
                            )}
                        </div>
                    ))}
                 </div>
                 <h2 className="cinzel text-4xl text-stone-100 font-bold mb-2">
                     {language === 'CN' ? sixYaoResult.hexagramName_cn : sixYaoResult.hexagramName}
                 </h2>
                 <p className="text-stone-500 uppercase tracking-widest text-sm mb-6">
                    {language === 'CN' ? sixYaoResult.hexagramName : sixYaoResult.hexagramName_cn}
                 </p>
                 <div className="w-full h-px bg-gradient-to-r from-transparent via-stone-500 to-transparent mb-6"></div>
                 <p className="text-stone-300 font-serif italic text-center max-w-lg opacity-80 text-lg">
                     "{sixYaoResult.originalText}"
                 </p>
             </div>

             {/* Interpretation */}
             <div className="bg-black/60 backdrop-blur-xl border border-stone-800 p-8 rounded-xl w-full shadow-2xl space-y-8">
                 <div className="flex items-center gap-3 border-b border-stone-800 pb-4">
                     <BaguaIcon className="text-stone-400 w-6 h-6" />
                     <h3 className="cinzel text-2xl text-stone-100">{t.guidance}</h3>
                 </div>
                 
                 {userQuestion && (
                    <div className="bg-stone-900/60 p-4 rounded-lg border border-white/5 italic text-stone-400 font-serif">
                        问: {userQuestion}
                    </div>
                 )}

                 <p className="text-lg text-stone-300 leading-9 font-light font-serif">
                     {sixYaoResult.interpretation}
                 </p>

                 <div className="grid grid-cols-2 gap-6 mt-8">
                       <div className="bg-stone-900/40 p-5 rounded-xl border border-stone-800 flex flex-col items-center text-center">
                          <span className="text-[10px] uppercase tracking-widest text-stone-500 mb-2">{t.power_color}</span>
                          <span className="text-stone-200 font-bold cinzel">{sixYaoResult.luckyColor}</span>
                       </div>
                       <div className="bg-stone-900/40 p-5 rounded-xl border border-stone-800 flex flex-col items-center text-center">
                          <span className="text-[10px] uppercase tracking-widest text-stone-500 mb-2">{t.lucky_number}</span>
                          <span className="text-stone-200 font-bold cinzel">{sixYaoResult.luckyNumber}</span>
                       </div>
                 </div>
                 
                 <button onClick={resetApp} className="w-full py-4 mt-8 bg-stone-900 border border-stone-700 text-stone-300 hover:bg-stone-800 transition-colors uppercase tracking-widest font-bold rounded cinzel">
                     {t.complete_btn}
                 </button>
             </div>
        </div>
      );
  };


  return (
    <div className={`min-h-screen text-slate-100 overflow-hidden relative selection:bg-amber-500/30 font-sans ${isSixYao ? 'theme-six-yao' : ''}`}>
      {mode === 'TAROT' ? <StarBackground /> : <BaguaBackground />}

      {/* Header */}
      <header className="fixed top-0 w-full p-6 flex justify-between items-center z-50 pointer-events-none">
        <div className={`flex items-center gap-2 pointer-events-auto backdrop-blur-md px-4 py-2 rounded-full border border-white/5 bg-black/40 shadow-lg ${isSixYao ? 'grayscale' : ''}`}>
          {mode === 'TAROT' ? (
              <Moon className="text-amber-400 w-5 h-5 animate-pulse" />
          ) : (
              <YinYangIcon className="text-white w-6 h-6 animate-spin-slow" spin={true} />
          )}
          <span className={`cinzel text-lg font-bold tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r ${isSixYao ? 'from-stone-200 to-stone-500' : 'from-amber-200 to-amber-500'}`}>
            {t.title}
          </span>
        </div>
        
        <div className="flex items-center gap-3 pointer-events-auto">
            <button
                onClick={toggleLanguage}
                className={`p-3 hover:bg-white/5 rounded-full transition-all border border-transparent font-bold font-serif w-12 h-12 flex items-center justify-center ${isSixYao ? 'text-stone-400 hover:text-white hover:border-white/20' : 'text-amber-200/70 hover:text-amber-400 hover:border-amber-500/30'}`}
            >
                {t.language_switch}
            </button>
            {appState !== 'INTRO' && (
                <button onClick={resetApp} className={`p-3 hover:bg-white/5 rounded-full transition-colors border border-transparent ${isSixYao ? 'text-stone-400 hover:text-white hover:border-white/20' : 'text-amber-200/50 hover:text-amber-400 hover:border-amber-500/30'}`}>
                    <RotateCcw size={20} />
                </button>
            )}
        </div>
      </header>

      <main className="container mx-auto px-4 min-h-screen flex flex-col items-center justify-center relative z-10 perspective-2000">
        
        {/* INTRO SCREEN - MODE SELECTION */}
        {appState === 'INTRO' && (
          <div className="text-center space-y-12 animate-float w-full max-w-4xl">
            {/* Title Block */}
            <div className="relative inline-block group cursor-default transform-style-3d mb-8">
               <div className={`absolute inset-0 blur-[100px] opacity-20 rounded-full animate-pulse-glow ${isSixYao ? 'bg-white' : 'bg-amber-500'}`}></div>
               <div className="relative z-10 perspective-1000">
                   <h1 className={`cinzel text-5xl md:text-8xl font-bold mb-2 text-transparent bg-clip-text drop-shadow-[0_0_15px_rgba(255,255,255,0.2)] bg-gradient-to-b ${isSixYao ? 'from-stone-100 via-stone-300 to-stone-500' : 'from-amber-100 via-amber-300 to-amber-600'}`}>
                     {t.fate_awaits_1}
                   </h1>
                   <h2 className="cinzel text-3xl md:text-6xl font-thin text-slate-400 tracking-[0.3em] uppercase">
                     {t.fate_awaits_2}
                   </h2>
               </div>
            </div>
            
            {/* Mode Switcher Carousel */}
            <div className="relative w-full h-[400px] flex items-center justify-center perspective-1000 overflow-visible">
                {/* Arrow Left */}
                <button 
                    onClick={() => toggleMode('left')}
                    className="absolute left-0 md:-left-12 z-20 p-4 text-white/50 hover:text-white transition-colors animate-pulse hover:animate-none bg-black/20 rounded-full backdrop-blur-sm"
                >
                    <ArrowLeft size={40} />
                </button>

                {/* Cards / Modes */}
                <div 
                    className="relative w-full h-full flex justify-center items-center transition-transform duration-700 ease-in-out transform-style-3d"
                >
                    {/* Tarot Mode Card */}
                    <div 
                        className={`absolute w-72 h-96 md:w-96 md:h-[28rem] rounded-3xl transition-all duration-700 ease-in-out cursor-pointer border border-amber-500/30 overflow-hidden group shadow-2xl ${mode === 'TAROT' ? 'opacity-100 scale-100 z-10 translate-x-0' : 'opacity-40 scale-75 -z-10 translate-x-full blur-sm grayscale'}`}
                        onClick={() => setMode('TAROT')}
                    >
                         <div className="absolute inset-0 bg-gradient-to-br from-slate-900 to-slate-950"></div>
                         <div className="absolute inset-0 bg-gradient-to-br from-purple-900 via-blue-900 to-black opacity-80 mix-blend-overlay transition-transform duration-1000 group-hover:scale-110"></div>
                         <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                            <span className="text-6xl mb-6 drop-shadow-lg">🎴</span>
                            <h3 className="cinzel text-3xl text-amber-100 font-bold mb-2">{t.mode_tarot}</h3>
                            <p className="text-sm text-slate-300 font-serif italic opacity-80">{t.subtitle}</p>
                            <div className={`mt-8 px-6 py-2 border border-amber-400/50 rounded-full text-amber-300 text-sm tracking-widest uppercase ${mode === 'TAROT' ? 'opacity-100' : 'opacity-0'}`}>
                                Selected
                            </div>
                         </div>
                    </div>

                    {/* Six Yao Mode Card */}
                    <div 
                        className={`absolute w-72 h-96 md:w-96 md:h-[28rem] rounded-3xl transition-all duration-700 ease-in-out cursor-pointer border border-stone-500/30 overflow-hidden group shadow-2xl ${mode === 'SIX_YAO' ? 'opacity-100 scale-100 z-10 translate-x-0' : 'opacity-40 scale-75 -z-10 -translate-x-full blur-sm'}`}
                        onClick={() => setMode('SIX_YAO')}
                    >
                         <div className="absolute inset-0 bg-gradient-to-br from-stone-900 to-black"></div>
                         {/* Background Pattern for Six Yao */}
                         <div className="absolute inset-0 flex items-center justify-center opacity-10">
                            <div className="w-[150%] h-[150%] border-[20px] border-white/20 rounded-full animate-spin-slow dashed"></div>
                         </div>
                         <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                             {/* Coins Icon */}
                            <div className="flex gap-2 mb-6 drop-shadow-lg opacity-90 grayscale">
                                <div className="w-12 h-12 rounded-full border-4 border-amber-700 bg-amber-900 flex items-center justify-center">
                                    <div className="w-4 h-4 bg-stone-900"></div>
                                </div>
                                <div className="w-12 h-12 rounded-full border-4 border-amber-700 bg-amber-900 flex items-center justify-center">
                                    <div className="w-4 h-4 bg-stone-900"></div>
                                </div>
                                <div className="w-12 h-12 rounded-full border-4 border-amber-700 bg-amber-900 flex items-center justify-center">
                                    <div className="w-4 h-4 bg-stone-900"></div>
                                </div>
                            </div>
                            <h3 className="cinzel text-3xl text-stone-100 font-bold mb-2">{t.mode_six_yao}</h3>
                            <p className="text-sm text-stone-300 font-serif italic opacity-80">{t.subtitle_six_yao}</p>
                            <div className={`mt-8 px-6 py-2 border border-white/50 rounded-full text-stone-200 text-sm tracking-widest uppercase ${mode === 'SIX_YAO' ? 'opacity-100' : 'opacity-0'}`}>
                                Selected
                            </div>
                         </div>
                    </div>
                </div>

                {/* Arrow Right */}
                <button 
                    onClick={() => toggleMode('right')}
                    className="absolute right-0 md:-right-12 z-20 p-4 text-white/50 hover:text-white transition-colors animate-pulse hover:animate-none bg-black/20 rounded-full backdrop-blur-sm"
                >
                    <ArrowRight size={40} />
                </button>
            </div>

            <div className="perspective-1000 mt-12">
                <button
                onClick={handleStart}
                className={`group relative px-16 py-6 bg-transparent font-bold uppercase tracking-[0.2em] transition-all duration-300 transform-style-3d hover:translate-z-10 ${isSixYao ? 'text-stone-300' : 'text-amber-400'}`}
                >
                    <div className={`absolute inset-0 border skew-x-12 group-hover:skew-x-0 transition-transform duration-500 backdrop-blur-sm ${isSixYao ? 'border-white/20 bg-stone-900/20' : 'border-amber-500/30 bg-amber-950/20'}`}></div>
                    <div className={`absolute inset-0 border -skew-x-12 group-hover:skew-x-0 transition-transform duration-500 ${isSixYao ? 'border-white/10' : 'border-amber-500/10'}`}></div>
                    <span className={`relative z-10 flex items-center justify-center gap-4 text-xl transition-colors ${isSixYao ? 'group-hover:text-white' : 'group-hover:text-amber-200'}`}>
                        {mode === 'TAROT' ? <Sparkles className="w-5 h-5 animate-pulse" /> : <Scroll className="w-5 h-5 animate-pulse" />}
                        {t.start_btn} 
                        {mode === 'TAROT' ? <Sparkles className="w-5 h-5 animate-pulse delay-75" /> : <Scroll className="w-5 h-5 animate-pulse delay-75" />}
                    </span>
                </button>
            </div>
          </div>
        )}

        {/* ZODIAC SELECTION (TAROT ONLY) */}
        {appState === 'ZODIAC_SELECT' && mode === 'TAROT' && (
          <div className="w-full max-w-7xl animate-fade-in-up py-20">
            <h2 className="cinzel text-4xl md:text-5xl text-center mb-16 text-amber-100 drop-shadow-lg tracking-widest">{t.select_sign}</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6 md:gap-8">
              {ZODIAC_SIGNS.map((sign, index) => (
                <TiltContainer
                  key={sign.id}
                  onClick={() => handleSignSelect(sign)}
                  className="relative group h-48 flex flex-col items-center justify-center bg-slate-900/40 border border-white/5 hover:border-amber-500/50 rounded-2xl cursor-pointer shadow-lg hover:shadow-amber-900/40 overflow-hidden backdrop-blur-sm"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="absolute inset-0 bg-radial-gradient from-amber-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  <span className="text-6xl mb-4 text-slate-400 group-hover:text-amber-400 drop-shadow-[0_0_10px_rgba(255,255,255,0.1)] group-hover:drop-shadow-[0_0_20px_rgba(245,158,11,0.6)] transition-all duration-300 relative z-10">
                    {sign.symbol}
                  </span>
                  <div className="relative z-10 text-center">
                    <span className="cinzel font-bold text-lg text-slate-200 group-hover:text-white tracking-widest block">
                        {language === 'CN' ? sign.name_cn : sign.name}
                    </span>
                    <span className="text-xs text-slate-500 group-hover:text-amber-300/70 mt-1 block uppercase font-serif tracking-widest">
                        {language === 'CN' ? sign.description_cn : sign.description}
                    </span>
                  </div>
                </TiltContainer>
              ))}
            </div>
          </div>
        )}

        {/* QUESTION INPUT (BOTH MODES) */}
        {appState === 'QUESTION_INPUT' && (
            <div className="w-full max-w-2xl animate-fade-in flex flex-col items-center">
                 {mode === 'TAROT' && selectedSign && (
                   <div className="animate-float mb-8 text-center opacity-80">
                      <span className="text-6xl text-amber-500 drop-shadow-md">{selectedSign.symbol}</span>
                      <p className="cinzel text-amber-200 mt-2 tracking-widest">{language === 'CN' ? selectedSign.name_cn : selectedSign.name}</p>
                   </div>
                 )}
                 {mode === 'SIX_YAO' && (
                     <div className="animate-float mb-8 text-center opacity-80">
                        <YinYangIcon className="w-20 h-20 text-stone-300/80 animate-spin-slow" spin={true} />
                        <p className="cinzel text-stone-200 mt-2 tracking-widest">{t.mode_six_yao}</p>
                     </div>
                 )}
                 
                 <h2 className={`cinzel text-3xl md:text-4xl text-center mb-8 tracking-widest ${isSixYao ? 'text-stone-100' : 'text-amber-100'}`}>{t.enter_question}</h2>
                 
                 <div className="w-full relative group">
                     {mode === 'TAROT' ? (
                        <div className="absolute -inset-1 bg-gradient-to-r from-amber-500 via-purple-500 to-blue-500 rounded-xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
                     ) : (
                        <div className="absolute -inset-1 bg-gradient-to-r from-stone-500 via-gray-500 to-stone-700 rounded-xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
                     )}
                     
                     <textarea
                        value={userQuestion}
                        onChange={(e) => setUserQuestion(e.target.value)}
                        placeholder={t.question_placeholder}
                        className={`relative w-full h-40 ${mode === 'TAROT' ? 'bg-slate-900/90' : 'bg-black/80'} border border-white/10 rounded-xl p-6 text-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-white/20 focus:ring-1 focus:ring-white/10 transition-all resize-none shadow-2xl backdrop-blur-sm font-serif`}
                     />
                 </div>

                 <button
                    onClick={handleQuestionSubmit}
                    disabled={!userQuestion.trim()}
                    className={`mt-10 group relative px-10 py-4 bg-transparent font-bold uppercase tracking-[0.15em] transition-all disabled:opacity-50 disabled:cursor-not-allowed ${isSixYao ? 'text-stone-300' : 'text-amber-400'}`}
                 >
                     <div className={`absolute inset-0 border rounded-full group-hover:bg-white/5 transition-colors ${isSixYao ? 'border-white/30' : 'border-amber-500/30'}`}></div>
                     <span className="flex items-center gap-3 relative z-10">
                        {t.submit_question} <Send size={18} />
                     </span>
                 </button>
            </div>
        )}

        {/* DECK INTERACTION (TAROT ONLY) */}
        {mode === 'TAROT' && renderDeckInteraction()}

        {/* SIX YAO COIN TOSS */}
        {mode === 'SIX_YAO' && renderCoinToss()}

        {/* READING GENERATION & LOADING */}
        {appState === 'READING_GENERATION' && (
           <div className="flex flex-col items-center w-full min-h-[60vh] justify-center space-y-12 animate-fade-in">
              {mode === 'TAROT' ? (
                  <div className="flex gap-4 md:gap-12 perspective-1000">
                      {selectedCards.map((card, i) => (
                            <div key={card.id} className="animate-float" style={{ animationDelay: `${i * 0.3}s` }}>
                                <Card3D card={card} isFlipped={false} index={i} isSelected={true} language={language} />
                            </div>
                      ))}
                  </div>
              ) : (
                  <div className="flex flex-col-reverse gap-2 opacity-50">
                       {/* Ghost Hexagram */}
                       {hexagramLines.map((line, i) => (
                           <div key={i} className={`w-32 h-3 bg-stone-300 rounded ${line.isChanging ? 'animate-pulse' : ''}`}></div>
                       ))}
                  </div>
              )}
              
              <div className="text-center space-y-6">
                  <div className={`inline-flex items-center justify-center p-6 rounded-full border relative ${isSixYao ? 'bg-white/5 border-white/20' : 'bg-amber-500/5 border-amber-500/20'}`}>
                     <div className={`absolute inset-0 rounded-full animate-ping opacity-20 ${isSixYao ? 'bg-white/20' : 'bg-amber-500/20'}`}></div>
                     {mode === 'TAROT' ? (
                         <Loader2 size={40} className="animate-spin text-amber-500" />
                     ) : (
                         <YinYangIcon className="w-12 h-12 text-stone-200 animate-spin-slow" spin={true} />
                     )}
                  </div>
                  <div>
                    <h3 className={`cinzel text-3xl animate-pulse mb-2 ${isSixYao ? 'text-stone-300' : 'text-amber-200'}`}>
                        {mode === 'TAROT' ? t.consulting : t.consulting_six_yao}
                    </h3>
                    <p className="text-slate-400 text-sm max-w-md mx-auto font-light tracking-wide">
                        {mode === 'TAROT' 
                            ? <><span className="text-amber-500 font-semibold">{language === 'CN' ? selectedSign?.name_cn : selectedSign?.name}</span> {t.consulting_desc}</>
                            : t.consulting_six_yao_desc
                        }
                    </p>
                  </div>
               </div>
           </div>
        )}

        {/* RESULT REVEAL */}
        {appState === 'RESULT' && (
            <>
                {mode === 'TAROT' && reading && (
                <div className="w-full max-w-[1400px] py-24 animate-fade-in pb-20">
                    <div className="flex flex-col xl:flex-row gap-16 items-start justify-center">
                        {/* Cards Display */}
                        <div className="w-full xl:w-2/3 grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-6 justify-items-center perspective-2000">
                            {/* PAST */}
                            <div className="flex flex-col items-center gap-8 group">
                            <h4 className="cinzel text-amber-500/60 text-sm tracking-[0.4em] uppercase">{t.past}</h4>
                            <div className="transform transition-transform duration-500 hover:scale-105 hover:-translate-y-2 hover:rotate-y-12 z-20">
                                <Card3D card={reading.past.card} isFlipped={true} index={0} isSelected={true} language={language} />
                            </div>
                            <div className="bg-slate-900/60 border border-white/5 p-6 rounded-xl backdrop-blur-sm relative overflow-hidden group-hover:border-amber-500/30 transition-colors w-full max-w-xs shadow-lg">
                                <div className="absolute top-0 left-0 w-1 h-full bg-amber-500/50"></div>
                                <h3 className="cinzel text-lg font-bold mb-3 text-amber-100">
                                    {language === 'CN' ? reading.past.card.name_cn : reading.past.card.name}
                                </h3>
                                <p className="text-slate-300 text-sm leading-relaxed font-light">{reading.past.interpretation}</p>
                            </div>
                            </div>

                            {/* PRESENT - Main Card */}
                            <div className="flex flex-col items-center gap-8 group md:-mt-12">
                            <h4 className="cinzel text-amber-400 text-base tracking-[0.4em] uppercase font-bold text-shadow-glow">{t.present}</h4>
                            <div className="transform transition-transform duration-500 hover:scale-110 hover:-translate-y-4 z-30">
                                <Card3D card={reading.present.card} isFlipped={true} index={1} isSelected={true} language={language} />
                            </div>
                            <div className="bg-slate-900/80 border border-amber-500/20 p-8 rounded-xl backdrop-blur-md relative overflow-hidden shadow-[0_0_30px_-10px_rgba(245,158,11,0.2)] w-full max-w-sm">
                                <div className="absolute top-0 left-0 w-1 h-full bg-amber-400"></div>
                                <h3 className="cinzel text-2xl font-bold mb-3 text-amber-100">
                                    {language === 'CN' ? reading.present.card.name_cn : reading.present.card.name}
                                </h3>
                                <p className="text-slate-200 text-sm leading-7 font-light">{reading.present.interpretation}</p>
                            </div>
                            </div>

                            {/* FUTURE */}
                            <div className="flex flex-col items-center gap-8 group">
                            <h4 className="cinzel text-amber-500/60 text-sm tracking-[0.4em] uppercase">{t.future}</h4>
                            <div className="transform transition-transform duration-500 hover:scale-105 hover:-translate-y-2 hover:-rotate-y-12 z-20">
                                <Card3D card={reading.future.card} isFlipped={true} index={2} isSelected={true} language={language} />
                            </div>
                            <div className="bg-slate-900/60 border border-white/5 p-6 rounded-xl backdrop-blur-sm relative overflow-hidden group-hover:border-amber-500/30 transition-colors w-full max-w-xs shadow-lg">
                                <div className="absolute top-0 left-0 w-1 h-full bg-amber-500/50"></div>
                                <h3 className="cinzel text-lg font-bold mb-3 text-amber-100">
                                    {language === 'CN' ? reading.future.card.name_cn : reading.future.card.name}
                                </h3>
                                <p className="text-slate-300 text-sm leading-relaxed font-light">{reading.future.interpretation}</p>
                            </div>
                            </div>
                        </div>

                        {/* Summary Panel */}
                        <div className="w-full xl:w-1/3 bg-slate-950/60 backdrop-blur-2xl border border-amber-500/10 rounded-2xl p-10 xl:sticky xl:top-24 shadow-2xl relative overflow-hidden group">
                            <div className="absolute -top-20 -right-20 w-60 h-60 bg-amber-500/5 rounded-full blur-3xl pointer-events-none group-hover:bg-amber-500/10 transition-colors duration-1000"></div>
                            
                            <div className="flex items-center gap-3 mb-8 pb-4 border-b border-white/5 relative z-10">
                            <div className="p-3 bg-amber-500/10 rounded-lg border border-amber-500/20">
                                <Stars className="text-amber-400 w-6 h-6" />
                            </div>
                            <h3 className="cinzel text-2xl font-bold text-slate-100">
                                {t.guidance}
                            </h3>
                            </div>

                            {userQuestion && (
                                <div className="mb-6 bg-amber-950/20 p-4 rounded-lg border border-amber-500/10 italic text-amber-100/60 text-sm relative z-10">
                                    " {userQuestion} "
                                </div>
                            )}
                            
                            <p className="text-lg text-slate-300 leading-9 mb-10 font-serif italic pl-6 border-l-2 border-amber-500/50 relative z-10">
                            "{reading.summary}"
                            </p>

                            <div className="grid grid-cols-2 gap-6 mb-10 relative z-10">
                            <div className="bg-black/40 p-5 rounded-xl border border-white/5 flex flex-col items-center text-center hover:border-amber-500/30 transition-colors">
                                <span className="text-[10px] uppercase tracking-widest text-slate-500 mb-3">{t.power_color}</span>
                                <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-amber-500 to-transparent opacity-50 mb-3"></div>
                                <span className="text-amber-300 font-bold cinzel text-lg">{reading.luckyColor}</span>
                            </div>
                            <div className="bg-black/40 p-5 rounded-xl border border-white/5 flex flex-col items-center text-center hover:border-amber-500/30 transition-colors">
                                <span className="text-[10px] uppercase tracking-widest text-slate-500 mb-3">{t.lucky_number}</span>
                                <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-amber-500 to-transparent opacity-50 mb-3"></div>
                                <span className="text-amber-300 font-bold text-4xl cinzel drop-shadow-md">{reading.luckyNumber}</span>
                            </div>
                            </div>

                            <button 
                                onClick={resetApp}
                                className="relative w-full py-5 bg-gradient-to-r from-amber-900/80 to-amber-700/80 hover:from-amber-800 hover:to-amber-600 text-amber-100 font-bold tracking-[0.2em] uppercase rounded-lg shadow-lg shadow-amber-900/20 transition-all transform hover:-translate-y-1 cinzel border border-amber-500/30 overflow-hidden z-10"
                            >
                                <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20"></div>
                                <span className="relative">{t.complete_btn}</span>
                            </button>
                        </div>
                    </div>
                </div>
                )}
                
                {mode === 'SIX_YAO' && renderSixYaoResult()}
            </>
        )}

        {/* ERROR STATE */}
        {appState === 'ERROR' && (
            <div className="flex flex-col items-center justify-center w-full min-h-[60vh] space-y-8 animate-fade-in">
                <div className="text-red-500/80">
                    <AlertTriangle size={80} />
                </div>
                <div className="text-center space-y-4">
                    <h3 className="cinzel text-3xl text-red-400">{t.error_title || 'API Error'}</h3>
                    <p className="text-slate-400 max-w-md mx-auto">{t.error_desc || 'There was an issue connecting to the API. Please try again later.'}</p>
                </div>
                <button 
                    onClick={resetApp}
                    className="relative py-3 px-12 bg-gradient-to-r from-red-900/80 to-red-700/80 hover:from-red-800 hover:to-red-600 text-red-100 font-bold tracking-[0.2em] uppercase rounded-lg shadow-lg shadow-red-900/20 transition-all transform hover:-translate-y-1 cinzel border border-red-500/30 overflow-hidden z-10"
                >
                    <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20"></div>
                    <span className="relative">{t.try_again || 'Try Again'}</span>
                </button>
            </div>
        )}
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 w-full p-4 text-center z-0 pointer-events-none opacity-40 mix-blend-plus-lighter">
        <p className="text-[10px] text-slate-500 uppercase tracking-widest">{t.footer}</p>
      </footer>
    </div>
  );
};

// Mount
const rootElement = document.getElementById('root');
if (!rootElement) throw new Error("Root element not found");
const root = createRoot(rootElement);
root.render(<App />);

export default App;
