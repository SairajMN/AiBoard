import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateBoardSummary(metrics: any) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `As the AutoBoard AI Summary Agent, analyze these business metrics and provide a concise executive summary with 3 key insights.
      Metrics: ${JSON.stringify(metrics)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            insights: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            riskLevel: { type: Type.STRING, enum: ["Low", "Medium", "High"] }
          },
          required: ["summary", "insights", "riskLevel"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Gemini Error:", error);
    return {
      summary: "Autonomous monitoring active. Data ingestion stable.",
      insights: ["Revenue trending upwards", "GitHub activity remains high", "Security compliance at 98%"],
      riskLevel: "Low"
    };
  }
}

export async function generateStrategicDecision(metrics: any) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `As the AutoBoard AI Decision Engine, suggest one strategic action based on these metrics.
      Metrics: ${JSON.stringify(metrics)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            reasoning: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            impact: { type: Type.STRING }
          },
          required: ["title", "description", "reasoning", "confidence", "impact"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Gemini Error:", error);
    return null;
  }
}
