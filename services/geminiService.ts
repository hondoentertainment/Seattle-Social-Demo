
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getPersonalizedRecommendation = async (interests: string[], neighborhood: string) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `User interests are ${interests.join(', ')} and they live in ${neighborhood}, Seattle. 
      Write a short, high-energy 2-sentence recommendation message for why they should explore the local music scene this weekend.`,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Ready for a legendary Seattle weekend? Your next favorite memory is just around the corner.";
  }
};

export const getFomoInsight = async (eventTitle: string, score: number) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `An event titled "${eventTitle}" has a FOMO score of ${score}/100. 
      Write a punchy, 1-sentence warning about why people are rushing to get tickets for this.`,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Tickets are flying! Don't be the one hearing about it on Monday.";
  }
};
