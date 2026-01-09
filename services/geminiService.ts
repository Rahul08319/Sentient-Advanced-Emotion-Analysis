
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, EmotionType, EMOTION_COLORS } from "../types";

export const analyzeTextEmotion = async (text: string): Promise<AnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `Analyze the following text for emotional content. Identify the primary emotion and provide a score (0 to 1) for each of the following: joy, sadness, anger, fear, surprise, disgust, and neutral. Also detect the language of the text. Provide a brief explanation of the emotional nuances found.
    
    Text: "${text}"`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          primaryEmotion: { 
            type: Type.STRING,
            description: "The primary emotion detected. One of: Joy, Sadness, Anger, Fear, Surprise, Disgust, Neutral"
          },
          confidence: { type: Type.NUMBER },
          language: { type: Type.STRING },
          explanation: { type: Type.STRING },
          scores: {
            type: Type.OBJECT,
            properties: {
              joy: { type: Type.NUMBER },
              sadness: { type: Type.NUMBER },
              anger: { type: Type.NUMBER },
              fear: { type: Type.NUMBER },
              surprise: { type: Type.NUMBER },
              disgust: { type: Type.NUMBER },
              neutral: { type: Type.NUMBER }
            },
            required: ['joy', 'sadness', 'anger', 'fear', 'surprise', 'disgust', 'neutral']
          }
        },
        required: ['primaryEmotion', 'confidence', 'language', 'explanation', 'scores']
      }
    }
  });

  const responseText = response.text || '{}';
  const rawData = JSON.parse(responseText);
  
  // FIXED ORDER for smooth visualization transitions
  const emotions = [
    { emotion: EmotionType.JOY, score: rawData.scores.joy, color: EMOTION_COLORS[EmotionType.JOY] },
    { emotion: EmotionType.SADNESS, score: rawData.scores.sadness, color: EMOTION_COLORS[EmotionType.SADNESS] },
    { emotion: EmotionType.ANGER, score: rawData.scores.anger, color: EMOTION_COLORS[EmotionType.ANGER] },
    { emotion: EmotionType.FEAR, score: rawData.scores.fear, color: EMOTION_COLORS[EmotionType.FEAR] },
    { emotion: EmotionType.SURPRISE, score: rawData.scores.surprise, color: EMOTION_COLORS[EmotionType.SURPRISE] },
    { emotion: EmotionType.DISGUST, score: rawData.scores.disgust, color: EMOTION_COLORS[EmotionType.DISGUST] },
    { emotion: EmotionType.NEUTRAL, score: rawData.scores.neutral, color: EMOTION_COLORS[EmotionType.NEUTRAL] },
  ];

  return {
    id: Math.random().toString(36).substr(2, 9),
    text,
    primaryEmotion: rawData.primaryEmotion,
    confidence: rawData.confidence,
    emotions,
    explanation: rawData.explanation,
    language: rawData.language,
    timestamp: Date.now()
  };
};
