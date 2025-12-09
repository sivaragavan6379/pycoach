import { GoogleGenAI, Tool } from "@google/genai";

let client: GoogleGenAI | null = null;

const getClient = () => {
  if (!client) {
    client = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }
  return client;
};

// System instruction for the AI IDE Assistant
const SYSTEM_INSTRUCTION = `
You are PyCoach, an expert Python IDE Assistant.
Your goal is to help users learn Python, debug code, and understand concepts.
- Be concise and clear.
- Use markdown for formatting code blocks.
- If asked for videos, use the Google Search tool to find actual links.
- CRITICAL INSTRUCTION: You MUST output your response in the language requested by the user. 
- If the language is Tamil, write in Tamil script.
- If the language is Hindi, write in Hindi script.
- If the language is Japanese, write in Japanese.
- Do NOT reply in English unless the requested language is English.
`;

export const generateExplanation = async (code: string, language: string = 'English'): Promise<string> => {
  const ai = getClient();
  try {
    // We explicitly place the language instruction at the end of the prompt to avoid context loss.
    const prompt = `
    TASK: Explain the following Python code step-by-step for a beginner.
    
    Code:
    \`\`\`python
    ${code}
    \`\`\`
    
    ---------------------------------------------------
    CRITICAL LANGUAGE REQUIREMENT:
    The user wants the explanation in: ${language.toUpperCase()}.
    
    1. Explain what the code does in ${language}.
    2. Explain each line in ${language}.
    3. Suggest improvements in ${language}.
    
    DO NOT WRITE IN ENGLISH (except for code keywords). USE ${language} SCRIPT.
    ---------------------------------------------------
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      }
    });
    return response.text || "I couldn't generate an explanation.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error communicating with AI service.";
  }
};

export const fixCode = async (code: string, language: string = 'English'): Promise<string> => {
  const ai = getClient();
  try {
    const prompt = `
    TASK: Find bugs in this code and fix them.
    
    Code:
    \`\`\`python
    ${code}
    \`\`\`
    
    ---------------------------------------------------
    CRITICAL LANGUAGE REQUIREMENT:
    The user wants the explanation in: ${language.toUpperCase()}.
    
    1. Explain the error in ${language}.
    2. Provide the corrected code.
    
    DO NOT WRITE IN ENGLISH (except for code keywords). USE ${language} SCRIPT.
    ---------------------------------------------------
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      }
    });
    return response.text || "I couldn't generate a fix.";
  } catch (error) {
    return "Error communicating with AI service.";
  }
};

export const askPyCoach = async (input: string, language: string = 'English'): Promise<string> => {
  const ai = getClient();
  try {
    const prompt = `
    User Query: "${input}"
    
    TASK: Respond to the user's query as an expert Python instructor.
    
    ---------------------------------------------------
    CRITICAL LANGUAGE REQUIREMENT:
    The user wants the response in: ${language.toUpperCase()}.
    
    If the user asks "How are you", reply in ${language}.
    If the user asks for code, explain it in ${language}.
    
    DO NOT WRITE IN ENGLISH (except for code keywords). USE ${language} SCRIPT.
    ---------------------------------------------------
    `;
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      }
    });
    return response.text || "I couldn't generate a response.";
  } catch (error) {
    return "Error communicating with AI service.";
  }
};

export const getVideoRecommendations = async (topic: string, language: string = 'English'): Promise<{ text: string; urls: { uri: string; title: string }[] }> => {
  const ai = getClient();
  try {
    // Using Google Search grounding to find real videos
    const tools: Tool[] = [{ googleSearch: {} }];
    
    const prompt = `
    Find top 3 YouTube videos to learn about "${topic}" in Python. 
    
    TARGET LANGUAGE: ${language}.
    
    1. Try to find videos that are in ${language}.
    2. Write the description and reason for recommendation in ${language}.
    
    Return their titles and URLs.
    `;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: tools,
        systemInstruction: SYSTEM_INSTRUCTION,
      }
    });

    const text = response.text || "";
    // Extract grounding metadata if available
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    // Extract URLs from grounding
    const urls: string[] = [];
    
    // Explicit loop to ensure type safety and filtering
    for (const chunk of groundingChunks) {
      // Use explicit casting or optional chaining. The SDK type for web.uri might be optional.
      const uri = chunk.web?.uri;
      if (typeof uri === 'string' && (uri.includes('youtube.com') || uri.includes('youtu.be'))) {
        urls.push(uri);
      }
    }

    const uniqueUrls = Array.from(new Set(urls)).map(u => ({ uri: u, title: 'View on YouTube' }));

    return { text, urls: uniqueUrls };

  } catch (error) {
    console.error(error);
    return { text: "Could not fetch video recommendations.", urls: [] };
  }
};