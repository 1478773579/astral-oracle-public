
export interface ZodiacSign {
  id: string;
  name: string;
  name_cn: string;
  dateRange: string;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  symbol: string; // Emoji or SVG path
  description: string;
  description_cn: string;
}

export interface TarotCard {
  id: number;
  name: string;
  name_cn: string;
  image: string; // Placeholder or description for image gen
  meaningUpright: string;
  meaningReversed: string;
  isReversed?: boolean;
}

export interface ReadingResult {
  past: {
    card: TarotCard;
    interpretation: string;
  };
  present: {
    card: TarotCard;
    interpretation: string;
  };
  future: {
    card: TarotCard;
    interpretation: string;
  };
  summary: string;
  luckyColor: string;
  luckyNumber: number;
}

export interface SixYaoResult {
    hexagramName: string;
    hexagramName_cn: string;
    originalText: string;
    interpretation: string;
    luckyColor: string;
    luckyNumber: number;
}

export type DivinationMode = 'TAROT' | 'SIX_YAO';

export type AppState = 'INTRO' | 'ZODIAC_SELECT' | 'QUESTION_INPUT' | 'SHUFFLE' | 'DRAW' | 'COIN_TOSS' | 'READING_GENERATION' | 'RESULT' | 'ERROR';

export type Language = 'EN' | 'CN';

// 0 = Tails (Yin side - usually value 2), 1 = Heads (Yang side - usually value 3)
// In Six Yao: 
// 1 Head + 2 Tails (3+2+2=7) = Young Yang (Solid)
// 2 Heads + 1 Tail (3+3+2=8) = Young Yin (Broken)
// 3 Tails (2+2+2=6) = Old Yin (Changing Broken -> Solid)
// 3 Heads (3+3+3=9) = Old Yang (Changing Solid -> Broken)
export type CoinFace = 0 | 1; 

export interface HexagramLine {
    value: 6 | 7 | 8 | 9;
    isChanging: boolean;
    isYang: boolean; // True = Solid, False = Broken
}
