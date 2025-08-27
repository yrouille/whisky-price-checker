import { GoogleGenAI } from "@google/genai";
import type { WhiskyPriceAnalysis, GroundingChunk } from '../types';

const fileToGenerativePart = (base64: string, mimeType: string) => {
  return {
    inlineData: {
      data: base64,
      mimeType,
    },
  };
};

const cleanJsonString = (text: string): string => {
    const match = text.match(/```json\s*([\s\S]*?)\s*```/);
    return match ? match[1] : text;
};

export const fetchWhiskyPrices = async (
    name: string, 
    image: { base64: string, mimeType: string } | null,
    apiKey: string
): Promise<{ analysis: WhiskyPriceAnalysis, sources: GroundingChunk[] }> => {
    if (!apiKey) {
        throw new Error("API Key is missing.");
    }
    const ai = new GoogleGenAI({ apiKey });

    const model = 'gemini-2.5-flash';

    const textPrompt = `You are a whisky price expert. Your goal is to identify the whisky provided and find its price across multiple online stores, with a strong preference for French retailers.
    
    1. Identify the exact whisky from the provided text prompt ${name ? `(name: "${name}")` : ''} and/or image.
    2. Use Google Search to find current prices for this specific whisky from at least 5 different online retailers. Prioritize searching for stores in France (.fr domains or stores known to operate in France).
    3. Return your findings as a single JSON object inside a JSON markdown block. The JSON object must conform to this structure: { "whiskyName": "Full Whisky Name", "prices": [{ "shopName": "Retailer Name", "price": 123.45, "url": "https://example.com/product" }] }.
    4. Ensure the prices are numeric and in Euros. Do not include any text other than the JSON object. If you cannot find enough data, return an empty prices array.`;
    
    const contents = image 
        ? { parts: [fileToGenerativePart(image.base64, image.mimeType), { text: textPrompt }] }
        : textPrompt;

    try {
        const response = await ai.models.generateContent({
            model,
            contents,
            config: {
                tools: [{ googleSearch: {} }],
            },
        });
        
        if (!response.text) {
            throw new Error("API returned no text in response.");
        }

        const jsonString = cleanJsonString(response.text);
        const analysis: WhiskyPriceAnalysis = JSON.parse(jsonString);

        if (!analysis.whiskyName || !Array.isArray(analysis.prices)) {
             throw new Error("Invalid JSON structure received from API.");
        }

        const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks as GroundingChunk[] || [];

        return { analysis, sources };

    } catch (error) {
        console.error("Error fetching whisky prices:", error);
        throw new Error("Failed to analyze whisky price. The model might be unable to identify the whisky or find prices.");
    }
};
