
export interface EmotionScore {
  emotion: string;
  score: number; // 0 to 1
  color: string;
}

export interface Feedback {
  rating: 'up' | 'down';
  comment: string;
  timestamp: number;
}

export interface AnalysisResult {
  id: string;
  text: string;
  primaryEmotion: string;
  confidence: number;
  emotions: EmotionScore[];
  explanation: string;
  language: string;
  timestamp: number;
  isSaved?: boolean; // New property for explicit saving
}

export enum EmotionType {
  JOY = 'Joy',
  SADNESS = 'Sadness',
  ANGER = 'Anger',
  FEAR = 'Fear',
  SURPRISE = 'Surprise',
  DISGUST = 'Disgust',
  NEUTRAL = 'Neutral'
}

export const DEFAULT_EMOTION_COLORS: Record<string, string> = {
  [EmotionType.JOY]: '#fbbf24',    // Amber
  [EmotionType.SADNESS]: '#60a5fa', // Blue
  [EmotionType.ANGER]: '#f87171',   // Red
  [EmotionType.FEAR]: '#a78bfa',    // Purple
  [EmotionType.SURPRISE]: '#fb923c', // Orange
  [EmotionType.DISGUST]: '#4ade80',  // Green
  [EmotionType.NEUTRAL]: '#94a3b8',  // Slate
};

// Keep for backward compatibility in service if needed, but components will prefer dynamic map
export const EMOTION_COLORS = DEFAULT_EMOTION_COLORS;
