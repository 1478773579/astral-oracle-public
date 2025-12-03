import { ReadingResult, TarotCard, ZodiacSign, Language, HexagramLine, SixYaoResult } from "../types";

const apiKey = process.env.DEEPSEEK_API_KEY || '';

// Helper to remove markdown code blocks if present
const cleanJsonString = (str: string): string => {
  // Remove any leading/trailing whitespace
  let cleaned = str.trim();
  
  // Remove markdown code block markers
  cleaned = cleaned.replace(/^```json\s*/i, '').replace(/\s*```$/i, '');
  cleaned = cleaned.replace(/^```\s*/i, '').replace(/\s*```$/i, '');
  
  // Remove any leading/trailing quotes
  cleaned = cleaned.replace(/^"/, '').replace(/"$/, '');
  
  return cleaned;
};

// DeepSeek API call function
const callDeepSeekAPI = async (prompt: string, responseSchema: any): Promise<any> => {
  try {
    console.log("Starting API call...");
    // Use the proxy URL to avoid CORS issues
    // Add timeout to prevent indefinite hanging
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
    
    const response = await fetch("/api/deepseek/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          {
            role: "system",
            content: "You are a helpful AI assistant. Always respond with valid JSON in the format specified by the user."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: {
          type: "json_object"
        },
        temperature: 0.7
      }),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    console.log("Response received:", response);
    console.log("Response status:", response.status);
    console.log("Response headers:", [...response.headers.entries()]);
    
    if (!response.ok) {
      throw new Error(`DeepSeek API error: ${response.statusText}`);
    }
    
    console.log("Reading response body...");
    // Try reading as text first to check if response is valid
    const responseText = await response.text();
    console.log("Response text:", responseText);
    
    console.log("Parsing JSON...");
    const data = JSON.parse(responseText);
    console.log("Parsed JSON structure:");
    console.log("- data keys:", Object.keys(data));
    
    if (data.choices && Array.isArray(data.choices)) {
      console.log("- choices length:", data.choices.length);
      if (data.choices[0]) {
        console.log("- choices[0] keys:", Object.keys(data.choices[0]));
        if (data.choices[0].message) {
          console.log("- message keys:", Object.keys(data.choices[0].message));
          if (data.choices[0].message.content) {
            console.log("- content type:", typeof data.choices[0].message.content);
            console.log("- content length:", data.choices[0].message.content.length);
            console.log("- content preview:", data.choices[0].message.content.substring(0, 200) + "...");
          }
        }
      }
    }
    
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("No content found in API response");
    }
    
    const cleanedContent = cleanJsonString(content);
    console.log("Cleaned content:", cleanedContent);
    
    const result = JSON.parse(cleanedContent);
    console.log("Final parsed result keys:", Object.keys(result));
    return result;
  } catch (error) {
    console.error("Error in API call:", error);
    throw error;
  }
};

export const generateFortune = async (
  sign: ZodiacSign,
  question: string,
  past: TarotCard,
  present: TarotCard,
  future: TarotCard,
  language: Language
): Promise<ReadingResult> => {
  
  console.log("generateFortune called");
  console.log("API Key available:", !!apiKey);
  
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
    The response MUST be in ${language === 'CN' ? 'Simplified Chinese' : 'English'} and MUST be in JSON format with these fields:
    
    For all languages:
    - past: { interpretation: "string" } - Interpretation of the past card
    - present: { interpretation: "string" } - Interpretation of the present card  
    - future: { interpretation: "string" } - Interpretation of the future card
    - summary: "string" - Overall summary of the reading
    - luckyColor: "string" - A lucky color for the user
    - luckyNumber: number - A lucky number for the user
    
    For Chinese responses, also include:
    - 解读: { 
        牌阵解析: { 
          过去: "string", 
          现在: "string", 
          未来: "string" 
        }, 
        整体启示: "string",
        幸运颜色: "string",
        幸运数字: number
      }
    
    Additionally, you may include these fields:
    - greeting: "string" - A friendly greeting
    - past_interpretation: "string" - Alternative field for past interpretation
    - present_interpretation: "string" - Alternative field for present interpretation
    - future_interpretation: "string" - Alternative field for future interpretation
    - connection: "string" - Connection between past, present, and future
    - closing: "string" - A closing message
    
    Keep the tone mystical but helpful.
  `;

  try {
    const responseSchema = {
      type: "object",
      properties: {
        past: {
          type: "object",
          properties: {
            interpretation: { type: "string" }
          }
        },
        present: {
          type: "object",
          properties: {
            interpretation: { type: "string" }
          }
        },
        future: {
          type: "object",
          properties: {
            interpretation: { type: "string" }
          }
        },
        summary: { type: "string" },
        luckyColor: { type: "string" },
        luckyNumber: { type: "integer" },
        解读: {
          type: "object",
          properties: {
            牌阵解析: {
              type: "object",
              properties: {
                过去: { type: "string" },
                现在: { type: "string" },
                未来: { type: "string" }
              }
            },
            整体启示: { type: "string" },
            幸运颜色: { type: "string" },
            幸运数字: { type: "integer" }
          }
        },
        // 添加用户提供的实际API响应结构
        greeting: { type: "string" },
        past_interpretation: { type: "string" },
        present_interpretation: { type: "string" },
        future_interpretation: { type: "string" },
        connection: { type: "string" },
        closing: { type: "string" }
      }
    };

    const data = await callDeepSeekAPI(prompt, responseSchema);
    console.log("API Response Data (raw):", JSON.stringify(data, null, 2));
    console.log("API Response keys:", Object.keys(data));
    console.log("Has '解读' property:", data.hasOwnProperty('解读'));
    if (data.解读) {
      console.log("解读 keys:", Object.keys(data.解读));
      console.log("Has '牌阵解析':", data.解读.hasOwnProperty('牌阵解析'));
      if (data.解读.牌阵解析) {
        console.log("牌阵解析 keys:", Object.keys(data.解读.牌阵解析));
        console.log("过去解读:", data.解读.牌阵解析.过去);
        console.log("现在解读:", data.解读.牌阵解析.现在);
        console.log("未来解读:", data.解读.牌阵解析.未来);
      }
      console.log("Has '整体启示':", data.解读.hasOwnProperty('整体启示'));
      if (data.解读.整体启示) {
        console.log("整体启示:", data.解读.整体启示);
      }
    }
    
    // Validate response structure and extract data with fallback to both formats
    let pastInterpretation = "";
    let presentInterpretation = "";
    let futureInterpretation = "";
    let summaryText = "";
    let luckyColor = "金色";
    let luckyNumber = 7;
    
    console.log("Extracting interpretations from API response...");
    console.log("API response data:", JSON.stringify(data, null, 2));
    
    // 尝试多种数据提取路径
    // 路径1: 根据用户提供的实际API响应结构 - 直接字段
    if (data.past_interpretation || data.present_interpretation || data.future_interpretation) {
      console.log("使用直接字段路径提取数据");
      pastInterpretation = data.past_interpretation || "";
      presentInterpretation = data.present_interpretation || "";
      futureInterpretation = data.future_interpretation || "";
      
      // 使用greeting + connection + closing作为summary
      summaryText = `${data.greeting || ""} ${data.connection || ""} ${data.closing || ""}`.trim();
      
      // 提取幸运颜色和数字
      luckyColor = data.luckyColor || data.lucky_color || "金色";
      luckyNumber = parseInt(data.luckyNumber || data.lucky_number || "7");
    }
    // 路径2: 解读.牌阵解析
    else if (data.解读?.牌阵解析) {
      console.log("使用解读.牌阵解析路径提取数据");
      pastInterpretation = data.解读.牌阵解析.过去 || "";
      presentInterpretation = data.解读.牌阵解析.现在 || "";
      futureInterpretation = data.解读.牌阵解析.未来 || "";
      summaryText = data.解读.整体启示 || "";
      
      // 提取幸运颜色和数字
      luckyColor = data.解读.幸运颜色 || "金色";
      luckyNumber = parseInt(data.解读.幸运数字 || "7");
    } 
    // 路径3: 直接属性
    else if (data.past?.interpretation || data.present?.interpretation || data.future?.interpretation) {
      console.log("使用直接属性路径提取数据");
      pastInterpretation = data.past?.interpretation || "";
      presentInterpretation = data.present?.interpretation || "";
      futureInterpretation = data.future?.interpretation || "";
      summaryText = data.summary || "";
      
      // 提取幸运颜色和数字
      luckyColor = data.luckyColor || "金色";
      luckyNumber = data.luckyNumber || 7;
    }
    // 路径4: 检查是否有其他可能的数据结构
    else {
      console.log("检查其他可能的数据结构...");
      // 检查是否有直接的过去/现在/未来字段
      if (data.过去) pastInterpretation = data.过去 || "";
      if (data.现在) presentInterpretation = data.现在 || "";
      if (data.未来) futureInterpretation = data.未来 || "";
      if (data.总结) summaryText = data.总结 || "";
      
      // 检查是否有其他可能的嵌套结构
      if (data.interpretations) {
        pastInterpretation = data.interpretations.past || data.interpretations.过去 || "";
        presentInterpretation = data.interpretations.present || data.interpretations.现在 || "";
        futureInterpretation = data.interpretations.future || data.interpretations.未来 || "";
      }
      
      console.log("使用备用路径提取数据");
    }
    
    // 如果没有提取到任何解读内容，设置默认值
    if (!pastInterpretation.trim()) {
      pastInterpretation = language === 'CN' ? "过去为你积累了宝贵的经验和智慧。" : "The past has accumulated valuable experience and wisdom for you.";
    }
    if (!presentInterpretation.trim()) {
      presentInterpretation = language === 'CN' ? "现在是你做出重要决定的时刻。" : "Now is the moment for you to make important decisions.";
    }
    if (!futureInterpretation.trim()) {
      futureInterpretation = language === 'CN' ? "未来充满希望和新的机遇。" : "The future is full of hope and new opportunities.";
    }
    if (!summaryText.trim()) {
      summaryText = language === 'CN' ? "相信自己的直觉，勇敢地面对未来。" : "Trust your intuition and face the future courageously.";
    }
    
    // 如果提取的解读内容为空，提供默认值
    if (!pastInterpretation.trim()) {
      pastInterpretation = language === 'CN' ? "过去为你积累了宝贵的经验和智慧。" : "The past has accumulated valuable experience and wisdom for you.";
    }
    if (!presentInterpretation.trim()) {
      presentInterpretation = language === 'CN' ? "现在是你做出重要决定的时刻。" : "Now is the moment for you to make important decisions.";
    }
    if (!futureInterpretation.trim()) {
      futureInterpretation = language === 'CN' ? "未来充满希望和新的机遇。" : "The future is full of hope and new opportunities.";
    }
    if (!summaryText.trim()) {
      summaryText = language === 'CN' ? "相信自己的直觉，勇敢地面对未来。" : "Trust your intuition and face the future courageously.";
    }
    
    console.log("提取的解读内容:");
    console.log("过去:", pastInterpretation);
    console.log("现在:", presentInterpretation);
    console.log("未来:", futureInterpretation);
    console.log("总结:", summaryText);
    
    console.log("Extracted interpretations:", {
      past: pastInterpretation,
      present: presentInterpretation,
      future: futureInterpretation,
      summary: summaryText,
      luckyColor: luckyColor,
      luckyNumber: luckyNumber
    });
    
    const validData = {
      past: { interpretation: pastInterpretation },
      present: { interpretation: presentInterpretation },
      future: { interpretation: futureInterpretation },
      summary: summaryText,
      luckyColor: luckyColor,
      luckyNumber: luckyNumber
    };

    return {
      past: { card: past, interpretation: validData.past.interpretation },
      present: { card: present, interpretation: validData.present.interpretation },
      future: { card: future, interpretation: validData.future.interpretation },
      summary: validData.summary,
      luckyColor: validData.luckyColor,
      luckyNumber: validData.luckyNumber
    };

  } catch (error) {
    console.error("DeepSeek API Error:", error);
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
        const responseSchema = {
            type: "object",
            properties: {
                hexagramName: { type: "string" },
                hexagramName_cn: { type: "string" },
                originalText: { type: "string" },
                interpretation: { type: "string" },
                luckyColor: { type: "string" },
                luckyNumber: { type: "integer" }
            }
        };

        const data = await callDeepSeekAPI(prompt, responseSchema) as SixYaoResult;

        // Validate SixYao response structure and provide fallback values if needed
        const validData = {
            hexagramName: data.hexagramName || "",
            hexagramName_cn: data.hexagramName_cn || "",
            originalText: data.originalText || "",
            interpretation: data.interpretation || "",
            luckyColor: data.luckyColor || "",
            luckyNumber: data.luckyNumber || 0
        };

        return validData as SixYaoResult;

    } catch (e) {
        console.error("Six Yao API Error", e);
        // Return smart fallback on API failure
        return getMockSixYaoResult(lines, language);
    }
}

// Mock data generation function
const getMockData = (past: TarotCard, present: TarotCard, future: TarotCard, language: Language): ReadingResult => {
  console.log("Using mock data for API response");
  
  const isCN = language === 'CN';
  const pastName = isCN ? past.name_cn : past.name;
  const presentName = isCN ? present.name_cn : present.name;
  const futureName = isCN ? future.name_cn : future.name;
  
  // 生成与实际API响应结构匹配的mock数据
  const mockReading = {
    greeting: isCN
      ? `亲爱的朋友，我感受到了你内心对未来的期待与好奇。`
      : `Dear friend, I feel your inner curiosity and anticipation for the future.`,
    
    past_interpretation: isCN
      ? `${pastName}代表过去的经历和积累，它提示你回顾过去的经验，从中汲取智慧。这是一段详细的过去解读内容，包含了丰富的信息和指导意义。`
      : `${pastName} represents past experiences and accumulation. It reminds you to reflect on past lessons and draw wisdom from them. This is a detailed past interpretation with rich information and guidance.`,
    
    present_interpretation: isCN
      ? `${presentName}象征现在的状态和挑战，它鼓励你面对当前的情况，保持积极的态度。这是一段详细的现在解读内容，帮助你理解当前的处境和应对方法。`
      : `${presentName} symbolizes current status and challenges. It encourages you to face the present situation with a positive attitude. This is a detailed present interpretation to help you understand your current situation and coping methods.`,
    
    future_interpretation: isCN
      ? `${futureName}预示未来的可能性和机遇，它提醒你抓住机会，迎接新的挑战。这是一段详细的未来解读内容，为你指明未来的发展方向。`
      : `${futureName} indicates future possibilities and opportunities. It reminds you to seize opportunities and embrace new challenges. This is a detailed future interpretation to guide your future direction.`,
    
    connection: isCN
      ? `这三张牌形成了一个强大的能量循环：过去的经验为现在提供智慧，现在的选择塑造未来的道路，未来的可能性反过来激励现在的行动。`
      : `These three cards form a powerful energy cycle: past experiences provide wisdom for the present, current choices shape future paths, and future possibilities in turn inspire present actions.`,
    
    closing: isCN
      ? `记住，你拥有创造自己命运的力量。相信内心的指引，勇敢前行吧！`
      : `Remember, you have the power to shape your own destiny. Trust your inner guidance and move forward bravely!`
  };
  
  // 构建总结内容
  const mockSummary = `${mockReading.greeting} ${mockReading.connection} ${mockReading.closing}`.trim();
  
  console.log("Generated mock interpretations:");
  console.log("Past:", mockReading.past_interpretation);
  console.log("Present:", mockReading.present_interpretation);
  console.log("Future:", mockReading.future_interpretation);
  console.log("Summary:", mockSummary);
  
  return {
    past: {
      card: past,
      interpretation: mockReading.past_interpretation
    },
    present: {
      card: present,
      interpretation: mockReading.present_interpretation
    },
    future: {
      card: future,
      interpretation: mockReading.future_interpretation
    },
    summary: mockSummary,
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