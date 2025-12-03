
import { GoogleGenAI, Type } from "@google/genai";
import { ReadingResult, TarotCard, ZodiacSign, Language, HexagramLine, SixYaoResult } from "../types";

const apiKey = process.env.API_KEY || '';

// Initialize client securely (assuming key is in env)
const ai = new GoogleGenAI({ apiKey });

// Helper to remove markdown code blocks if present
const cleanJsonString = (str: string): string => {
  return str.replace(/^```json\s*/, '').replace(/\s*```$/, '');
};

export const generateFortune = async (
  sign: ZodiacSign,
  question: string,
  past: TarotCard,
  present: TarotCard,
  future: TarotCard,
  language: Language
): Promise<ReadingResult> => {
  
  if (!apiKey) {
      console.warn("No API Key provided. Returning mock data.");
      return getMockData(past, present, future, language);
  }

  const signName = language === 'CN' ? sign.name_cn : sign.name;
  const pastName = language === 'CN' ? past.name_cn : past.name;
  const presentName = language === 'CN' ? present.name_cn : present.name;
  const futureName = language === 'CN' ? future.name_cn : future.name;
  const reversedText = language === 'CN' ? '逆位 (Reversed)' : 'Reversed';
  const uprightText = language === 'CN' ? '正位 (Upright)' : 'Upright';
  const userQuestion = question ? `User's Question: "${question}"` : 'User has a general inquiry about their destiny.';

  const prompt = `
    You are a mystical, wise, and slightly enigmatic Tarot reader.
    User Sign: ${signName} (${sign.dateRange})
    ${userQuestion}
    Language: ${language === 'CN' ? 'Simplified Chinese (zh-CN)' : 'English'}
    
    Cards Drawn:
    1. Past: ${pastName} (${past.isReversed ? reversedText : uprightText})
    2. Present: ${presentName} (${present.isReversed ? reversedText : uprightText})
    3. Future: ${futureName} (${future.isReversed ? reversedText : uprightText})

    Provide a fortune telling reading connecting the zodiac sign's current energy and their specific question (if provided) with these cards.
    The response MUST be in ${language === 'CN' ? 'Simplified Chinese' : 'English'}.
    Keep the tone mystical but helpful.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            past: {
              type: Type.OBJECT,
              properties: {
                interpretation: { type: Type.STRING }
              }
            },
            present: {
              type: Type.OBJECT,
              properties: {
                interpretation: { type: Type.STRING }
              }
            },
            future: {
              type: Type.OBJECT,
              properties: {
                interpretation: { type: Type.STRING }
              }
            },
            summary: { type: Type.STRING },
            luckyColor: { type: Type.STRING },
            luckyNumber: { type: Type.INTEGER }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No text response from Gemini");

    const cleanText = cleanJsonString(text);
    const data = JSON.parse(cleanText);

    return {
      past: { card: past, interpretation: data.past.interpretation },
      present: { card: present, interpretation: data.present.interpretation },
      future: { card: future, interpretation: data.future.interpretation },
      summary: data.summary,
      luckyColor: data.luckyColor,
      luckyNumber: data.luckyNumber
    };

  } catch (error) {
    console.error("Gemini API Error:", error);
    return getMockData(past, present, future, language);
  }
};

export const generateSixYaoFortune = async (
    lines: HexagramLine[],
    question: string,
    language: Language
): Promise<SixYaoResult> => {
    // If no API key, immediately use smart fallback based on lines
    if (!apiKey) {
        return getMockSixYaoResult(lines, language);
    }

    // Construct lines description from Bottom (Line 1) to Top (Line 6)
    // The input array `lines` should be ordered from toss 1 (bottom) to toss 6 (top).
    const linesDesc = lines.map((l, i) => {
        let type = '';
        if (l.value === 6) type = 'Old Yin (Changing Broken)';
        if (l.value === 7) type = 'Young Yang (Solid)';
        if (l.value === 8) type = 'Young Yin (Broken)';
        if (l.value === 9) type = 'Old Yang (Changing Solid)';
        return `Line ${i + 1} (Bottom is 1): ${type}`;
    }).join('\n');

    const prompt = `
        You are a master of the I Ching (Book of Changes) and Six Yao divination.
        User's Question: "${question}"
        Language: ${language === 'CN' ? 'Simplified Chinese' : 'English'}

        The user has cast a hexagram with the following lines (from bottom to top):
        ${linesDesc}

        1. Identify the Main Hexagram (Ben Gua) and the Changing Hexagram (Zhi Gua) if there are changing lines.
        2. Provide the name of the Hexagram in Chinese and English.
        3. Interpret the meaning based on the user's question. Focus on the Judgment and relevant moving lines.
        4. Provide a helpful, mystical summary.

        Response format (JSON ONLY, no markdown):
        {
            "hexagramName": "English Name",
            "hexagramName_cn": "Chinese Name",
            "originalText": "A short quote or judgment text from the I Ching for this hexagram.",
            "interpretation": "Detailed interpretation of the result regarding the question.",
            "luckyColor": "Color string",
            "luckyNumber": Integer
        }
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        hexagramName: { type: Type.STRING },
                        hexagramName_cn: { type: Type.STRING },
                        originalText: { type: Type.STRING },
                        interpretation: { type: Type.STRING },
                        luckyColor: { type: Type.STRING },
                        luckyNumber: { type: Type.INTEGER }
                    }
                }
            }
        });

        const text = response.text;
        if (!text) throw new Error("No response");
        
        const cleanText = cleanJsonString(text);
        return JSON.parse(cleanText) as SixYaoResult;

    } catch (e) {
        console.error("Six Yao API Error", e);
        // Return smart fallback on API failure
        return getMockSixYaoResult(lines, language);
    }
}

const getMockData = (past: TarotCard, present: TarotCard, future: TarotCard, language: Language): ReadingResult => {
    const isCN = language === 'CN';
    return {
      past: { 
        card: past, 
        interpretation: isCN 
            ? "昨日的阴影依然存在，但它们构成了你今日站立的基石。" 
            : "The shadows of yesterday linger, but they have built the foundation you stand upon." 
      },
      present: { 
        card: present, 
        interpretation: isCN
            ? "能量此刻正在流动。抓住现在赋予你的清晰。"
            : "Energy flows through this moment. Seize the clarity that is offered to you now." 
      },
      future: { 
        card: future, 
        interpretation: isCN
            ? "前方的道路虽然迷雾重重，但这张牌暗示有一束光在指引你的命运。"
            : "The path ahead is misty, yet this card suggests a light guiding you towards your destiny." 
      },
      summary: isCN
        ? "群星排列暗示这是一个反思和循序渐进的时刻。"
        : "The stars align to suggest a time of reflection and gradual action.",
      luckyColor: isCN ? "午夜蓝" : "Midnight Blue",
      luckyNumber: 7
    };
};

// --- Mock Six Yao Logic ---
// Basic mapping for fallback to ensure no "Error" is shown

const HEXAGRAM_NAMES: {[key: string]: {en: string, cn: string, text_en: string, text_cn: string}} = {
    "111111": { en: "The Creative", cn: "乾为天", text_en: "Great success. Persistence pays off.", text_cn: "元亨利贞。" },
    "000000": { en: "The Receptive", cn: "坤为地", text_en: "Supreme success. The mare's perseverance brings good fortune.", text_cn: "元亨，利牝马之贞。" },
    "100010": { en: "Water", cn: "坎为水", text_en: "Repeated danger. Keep the heart true.", text_cn: "习坎，有孚，维心亨，行有尚。" },
    "101101": { en: "Fire", cn: "离为火", text_en: "Perseverance brings success. Take care of the cow.", text_cn: "利贞，亨。畜牝牛，吉。" },
    // Defaults for generic combinations
    "default": { en: "Transformation", cn: "变化之象", text_en: "Change is the only constant.", text_cn: "易穷则变，变则通，通则久。" }
};

const getMockSixYaoResult = (lines: HexagramLine[], language: Language): SixYaoResult => {
    // Construct binary string from lines (Bottom to Top)
    // 1 = Yang (Solid), 0 = Yin (Broken)
    const binaryKey = lines.map(l => l.isYang ? '1' : '0').join('');
    
    // Find exact match or use default
    const info = HEXAGRAM_NAMES[binaryKey] || HEXAGRAM_NAMES["default"];
    const isCN = language === 'CN';

    return {
        hexagramName: info.en,
        hexagramName_cn: info.cn,
        originalText: isCN ? info.text_cn : info.text_en,
        interpretation: isCN 
            ? "卦象显示目前的局势正在发生微妙的变化。如果遇到阻碍，保持耐心，顺应自然之道，好运自会到来。切勿急于求成，内心的平静是关键。" 
            : "The hexagram suggests that the current situation is undergoing subtle changes. If you encounter obstacles, patience and aligning with the Tao will bring good fortune. Do not rush; inner peace is key.",
        luckyColor: isCN ? "玄青" : "Dark Slate",
        luckyNumber: Math.floor(Math.random() * 9) + 1
    };
};
