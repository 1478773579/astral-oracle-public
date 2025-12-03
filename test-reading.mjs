// Test script to verify API response parsing logic
import dotenv from 'dotenv';
dotenv.config();

// Mock API response data - simulating the response from DeepSeek API
const mockApiResponse = {
  id: "chatcmpl-32a21f0d-16a6-44a7-9780-b67839c0c4d2",
  object: "chat.completion",
  created: 1739668563,
  model: "deepseek-chat",
  choices: [
    {
      index: 0,
      message: {
        role: "assistant",
        content: `{
          "解读": {
            "牌阵解析": {
              "过去": "在过去的阶段，你可能经历了一段自我探索的时期，内心充满了对未知的好奇和对自我认知的渴望。这段经历让你更加清楚自己的价值观和人生目标。",
              "现在": "目前，你正处于一个重要的转折点，面临着选择和决策。你需要相信自己的直觉，同时也要考虑现实因素。",
              "未来": "展望未来，你将迎来新的机遇和挑战。保持开放的心态，勇敢地面对变化，你将能够实现自己的梦想。"
            },
            "整体启示": "生活是一场不断成长的旅程，每一个选择都将引导你走向不同的道路。相信自己的能力，追随内心的声音，你将创造出属于自己的美好未来。"
          },
          "luckyColor": "紫色",
          "luckyNumber": 8
        }`
      },
      finish_reason: "stop"
    }
  ],
  usage: {
    prompt_tokens: 1000,
    completion_tokens: 200,
    total_tokens: 1200
  },
  system_fingerprint: "20241022"
};

// Clean JSON string function (same as in deepseekService.ts)
const cleanJsonString = (str) => {
  return str.replace(/^```json\s*/, '').replace(/\s*```$/, '');
};

// Simulate API response processing
const processApiResponse = (response) => {
  console.log("Step 1: Extracting content from API response...");
  const content = response.choices[0].message.content;
  console.log("Raw content:", content);
  
  console.log("\nStep 2: Cleaning JSON string...");
  const cleanedContent = cleanJsonString(content);
  console.log("Cleaned content:", cleanedContent);
  
  console.log("\nStep 3: Parsing JSON...");
  const data = JSON.parse(cleanedContent);
  console.log("Parsed data:", JSON.stringify(data, null, 2));
  
  console.log("\nStep 4: Extracting readings...");
  // Extract data with fallback to both formats
  let pastInterpretation = "";
  let presentInterpretation = "";
  let futureInterpretation = "";
  let summaryText = "";
  let luckyColor = "金色";
  let luckyNumber = 7;
  
  // Try new format first: 解读.牌阵解析
  if (data.解读?.牌阵解析) {
    console.log("Using new format: 解读.牌阵解析");
    pastInterpretation = data.解读.牌阵解析.过去 || "";
    presentInterpretation = data.解读.牌阵解析.现在 || "";
    futureInterpretation = data.解读.牌阵解析.未来 || "";
    summaryText = data.解读.整体启示 || "";
  } 
  // Fallback to old format: direct properties
  else {
    console.log("Using old format: direct properties");
    pastInterpretation = data.past?.interpretation || "";
    presentInterpretation = data.present?.interpretation || "";
    futureInterpretation = data.future?.interpretation || "";
    summaryText = data.summary || "";
  }
  
  // Extract lucky fields from either format
  if (data.luckyColor) luckyColor = data.luckyColor;
  if (data.luckyNumber) luckyNumber = data.luckyNumber;
  
  console.log("\nExtracted interpretations:");
  console.log("Past:", pastInterpretation);
  console.log("Present:", presentInterpretation);
  console.log("Future:", futureInterpretation);
  console.log("Summary:", summaryText);
  console.log("Lucky Color:", luckyColor);
  console.log("Lucky Number:", luckyNumber);
  
  return {
    past: { interpretation: pastInterpretation },
    present: { interpretation: presentInterpretation },
    future: { interpretation: futureInterpretation },
    summary: summaryText,
    luckyColor: luckyColor,
    luckyNumber: luckyNumber
  };
};

// Run the test
console.log("Testing API response parsing logic...\n");
try {
  const result = processApiResponse(mockApiResponse);
  console.log("\nTest completed successfully!");
  console.log("Final result:", JSON.stringify(result, null, 2));
} catch (error) {
  console.error("Error during testing:", error);
  process.exit(1);
}
