
import { GoogleGenAI, Type } from "@google/genai";
import { Point } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function generateAILevel(prompt: string): Promise<{ name: string, walls: Point[] }> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Create a level map for a 25x25 grid Snake game based on this theme: "${prompt}".
      The level consists of walls. Walls are individual coordinate points (x, y) where 0 <= x,y < 25.
      Avoid filling more than 25% of the grid. Ensure the center (12, 12) is clear.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            walls: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.INTEGER },
                  y: { type: Type.INTEGER }
                },
                required: ["x", "y"]
              }
            }
          },
          required: ["name", "walls"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Failed to generate level:", error);
    return { name: "Error Valley", walls: [] };
  }
}

export async function getRetroTaunt(score: number): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `The player just finished a game of Snake with a score of ${score}. 
      Give me a cheerful, super encouraging, 8-bit retro game style message (max 60 chars). 
      Make it sound like a friendly narrator or a celebration of their effort. 
      Use terms like "Great run", "Viral star", "Keep it up", "You're trending".`,
      config: {
        temperature: 0.9
      }
    });
    return response.text.trim();
  } catch {
    return "STUNNING PERFORMANCE! READY FOR MORE?";
  }
}
