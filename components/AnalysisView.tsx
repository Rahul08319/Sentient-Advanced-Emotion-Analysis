
import React, { useState, useEffect, useMemo } from 'react';
import { AnalysisResult, DEFAULT_EMOTION_COLORS, Feedback, EmotionType } from '../types';
import EmotionChart from './EmotionChart';
import { getContrastColor } from '../App';

interface AnalysisViewProps {
  result: AnalysisResult;
  isUpdating?: boolean;
  colorMap?: Record<string, string>;
  existingFeedback?: Feedback;
  onSubmitFeedback: (id: string, feedback: Omit<Feedback, 'timestamp'>) => void;
  onSave: (id: string) => void;
}

const AnalysisView: React.FC<AnalysisViewProps> = ({ 
  result, 
  isUpdating, 
  colorMap, 
  existingFeedback, 
  onSubmitFeedback,
  onSave
}) => {
  const activeColors = colorMap || DEFAULT_EMOTION_COLORS;
  const primaryColor = activeColors[result.primaryEmotion] || '#94a3b8';
  const textColor = getContrastColor(primaryColor);

  const [rating, setRating] = useState<'up' | 'down' | null>(existingFeedback?.rating || null);
  const [comment, setComment] = useState(existingFeedback?.comment || '');
  const [isExpanded, setIsExpanded] = useState(false);
  const [showCopyStatus, setShowCopyStatus] = useState(false);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);

  // Sync state with existing feedback when result changes
  useEffect(() => {
    setRating(existingFeedback?.rating || null);
    setComment(existingFeedback?.comment || '');
    setIsExpanded(false); 
    setShowSaveSuccess(false);
  }, [existingFeedback, result.id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return;
    onSubmitFeedback(result.id, { rating, comment });
  };

  const handleSaveClick = () => {
    onSave(result.id);
    setShowSaveSuccess(true);
    setTimeout(() => setShowSaveSuccess(false), 3000);
  };

  const handleShare = async () => {
    const shareTitle = 'Emotional Analysis Result | Sentient AI';
    const shareText = `Emotion Analysis for: "${result.text}"\n\nResult: ${result.primaryEmotion.toUpperCase()}\nConfidence: ${(result.confidence * 100).toFixed(0)}%\n\nReasoning: ${result.explanation}\n\nAnalyzed via Sentient AI`;
    const shareUrl = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(`${shareText}\n\nLink: ${shareUrl}`);
        setShowCopyStatus(true);
        setTimeout(() => setShowCopyStatus(false), 3000);
      }
    } catch (err) {
      console.error('Sharing failed:', err);
    }
  };

  /**
   * Highlights keywords and emotions in the text for improved readability
   */
  const highlightedExplanation = useMemo(() => {
    const text = result.explanation;
    const emotions = Object.values(EmotionType);
    
    const keyTerms = [
      'intensity', 'intensities', 
      'nuance', 'nuances', 'nuanced', 
      'sentiment', 'sentiments', 
      'detected', 'detecting',
      'predominant', 'predominantly',
      'context', 'contextual',
      'analytical', 'analysis',
      'emotional', 'emotionally',
      'valence', 'arousal', 'profile',
      'score', 'scores', 'scoring',
      'indicative', 'indicator',
      'expression', 'expressions',
      'tone', 'mood',
      'polarity', 'subjectivity', 'connotation', 
      'emotive language', 'affective state'
    ];
    
    const emotionPattern = emotions.map(e => `\\b${e}\\b`);
    const termsPattern = keyTerms.map(t => `\\b${t}\\b`);
    
    const combinedPatterns = [...emotionPattern, ...termsPattern].sort((a, b) => b.length - a.length);
    const regex = new RegExp(`(${combinedPatterns.join('|')})`, 'gi');
    
    const parts = text.split(regex);

    return parts.map((part, i) => {
      const lowerPart = part.toLowerCase();
      const matchedEmotion = emotions.find(e => e.toLowerCase() === lowerPart);
      const matchedKeyTerm = keyTerms.find(t => t.toLowerCase() === lowerPart);

      if (matchedEmotion) {
        const color = activeColors[matchedEmotion];
        return (
          <span 
            key={i} 
            className="font-bold px-1.5 py-0.5 rounded-md transition-all inline-block border mx-0.5"
            style={{ 
              color: color,
              backgroundColor: `${color}1A`, 
              borderColor: `${color}33`   
            }}
          >
            {part}
          </span>
        );
      }

      if (matchedKeyTerm) {
        return (
          <span 
            key={i} 
            className="font-bold text-indigo-700 dark:text-indigo-300 underline decoration-indigo-300/50 dark:decoration-indigo-700/50 decoration-2 underline-offset-2"
          >
            {part}
          </span>
        );
      }

      return part;
    });
  }, [result.explanation, activeColors]);

  const TEXT_THRESHOLD = 280;
  const isReasoningLong = result.explanation.length > TEXT_THRESHOLD;
  
  return (
    <article 
      className={`space-y-8 transition-all duration-500 pb-10 ${isUpdating ? 'opacity-60 grayscale-[0.2]' : 'opacity-100'}`}
      aria-labelledby="analysis-title"
    >
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h2 id="analysis-title" className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <i className="fa-solid fa-microchip text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
          Active Insights
        </h2>
        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              onClick={handleSaveClick}
              disabled={result.isSaved}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 focus:ring-4 focus:ring-indigo-500/50 focus:outline-none ${
                result.isSaved 
                ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 border border-transparent'
              }`}
            >
              <i className={`fa-solid ${result.isSaved ? 'fa-bookmark' : 'fa-save'}`}></i>
              {result.isSaved ? 'Saved to Vault' : 'Save Analysis'}
            </button>
            {showSaveSuccess && (
               <div 
               aria-live="assertive"
               className="absolute top-full right-0 mt-2 px-3 py-1 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest rounded-lg shadow-lg animate-in fade-in slide-in-from-top-1 duration-200 z-20"
             >
               Stored in Vault!
             </div>
            )}
          </div>

          <div className="relative">
            <button
              onClick={handleShare}
              aria-label="Share this analysis result"
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:border-indigo-500 dark:hover:border-indigo-500 hover:text-indigo-600 transition-all shadow-sm active:scale-95 focus:ring-4 focus:ring-indigo-500/50 focus:outline-none"
            >
              <i className="fa-solid fa-share-nodes" aria-hidden="true"></i>
              Share
            </button>
            {showCopyStatus && (
              <div 
                aria-live="assertive"
                className="absolute top-full right-0 mt-2 px-3 py-1 bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest rounded-lg shadow-lg animate-in fade-in slide-in-from-top-1 duration-200 z-20"
              >
                Copied!
              </div>
            )}
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
        {isUpdating && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/40 dark:bg-slate-900/40 backdrop-blur-[2px] rounded-3xl" aria-hidden="true">
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-widest">Re-evaluating...</span>
            </div>
          </div>
        )}
        
        <section className="md:col-span-1 glass dark:dark-glass p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center overflow-hidden">
          <div 
            className="w-24 h-24 rounded-full flex items-center justify-center text-4xl mb-4 shadow-lg ring-4 ring-offset-4 transition-all duration-700"
            style={{ backgroundColor: primaryColor, color: textColor }}
            aria-hidden="true"
          >
            {result.primaryEmotion === 'Joy' && '😊'}
            {result.primaryEmotion === 'Sadness' && '😢'}
            {result.primaryEmotion === 'Anger' && '😠'}
            {result.primaryEmotion === 'Fear' && '😨'}
            {result.primaryEmotion === 'Surprise' && '😲'}
            {result.primaryEmotion === 'Disgust' && '🤢'}
            {result.primaryEmotion === 'Neutral' && '😐'}
          </div>
          <h3 className="text-sm font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Primary Tone</h3>
          <p className="text-3xl font-black mt-1 transition-colors duration-700" style={{ color: primaryColor }}>{result.primaryEmotion}</p>
          <div className="mt-4 flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{(result.confidence * 100).toFixed(0)}% Certainty</span>
          </div>
          <div className="mt-2 text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-tighter">
            Detected Language: <span className="text-slate-800 dark:text-slate-200">{result.language}</span>
          </div>
        </section>

        <section className="md:col-span-2 glass dark:dark-glass p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800" aria-label="Emotional Profile Distribution">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold flex items-center gap-2 text-slate-900 dark:text-white">
              <i className="fa-solid fa-chart-simple text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
              Emotional Profile
            </h3>
          </div>
          <EmotionChart data={result.emotions} colorMap={activeColors} />
        </section>
      </div>

      <section 
        className={`glass dark:dark-glass p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 relative overflow-hidden transition-all duration-700 ${isUpdating ? 'opacity-50 scale-[0.99]' : 'opacity-100 scale-100'}`} 
        aria-label="AI Explanation"
      >
        <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none" aria-hidden="true">
            <i className="fa-solid fa-quote-right text-6xl text-indigo-900 dark:text-indigo-400"></i>
        </div>
        <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-slate-900 dark:text-white">
          <i className="fa-solid fa-wand-magic-sparkles text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
          AI Reasoning
        </h3>
        <blockquote className="text-slate-700 dark:text-slate-300 text-sm italic border-l-4 border-indigo-400 pl-4 py-2 mb-6 bg-slate-100/50 dark:bg-slate-800/50 rounded-r-xl">
          &ldquo;{result.text}&rdquo;
        </blockquote>
        
        <div className="relative">
          <div 
            key={result.id}
            style={{ 
              maxHeight: isExpanded ? '1200px' : '4.8rem' 
            }}
            className="relative transition-all duration-1000 ease-in-out overflow-hidden"
          >
            <div className="text-slate-800 dark:text-slate-100 text-base leading-relaxed font-medium animate-in fade-in slide-in-from-bottom-4 ease-out">
              {highlightedExplanation}
            </div>

            {isReasoningLong && !isExpanded && (
              <div 
                className="absolute bottom-0 left-0 w-full h-12 bg-gradient-to-t from-white dark:from-slate-900 via-white/80 dark:via-slate-900/80 to-transparent pointer-events-none transition-opacity duration-500"
                aria-hidden="true"
              />
            )}
          </div>
          
          {isReasoningLong && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="mt-4 text-xs font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-all flex items-center gap-2 focus:outline-none focus:ring-4 focus:ring-indigo-500/50 rounded px-2 py-1 active:scale-95 group"
              aria-expanded={isExpanded}
            >
              <div className={`transition-transform duration-500 ease-out ${isExpanded ? 'rotate-180' : 'rotate-0'}`}>
                <i className="fa-solid fa-chevron-down" aria-hidden="true"></i>
              </div>
              <span>{isExpanded ? 'Show Less' : 'Read Full Reasoning'}</span>
            </button>
          )}
        </div>
      </section>

      {/* Feedback Section */}
      <section className="glass dark:dark-glass p-8 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800" aria-labelledby="feedback-title">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 id="feedback-title" className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <i className="fa-solid fa-comment-medical text-indigo-600 dark:text-indigo-400" aria-hidden="true"></i>
              Accuracy Feedback
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Was this analysis helpful? Your feedback improves the system.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => !existingFeedback && setRating('up')}
              disabled={!!existingFeedback}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all focus-visible:ring-4 focus-visible:ring-indigo-500/50 ${
                rating === 'up'
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 shadow-inner'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              aria-label="Mark as accurate"
              aria-pressed={rating === 'up'}
            >
              <i className="fa-solid fa-thumbs-up text-xl" aria-hidden="true"></i>
            </button>
            <button
              onClick={() => !existingFeedback && setRating('down')}
              disabled={!!existingFeedback}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all focus-visible:ring-4 focus-visible:ring-indigo-500/50 ${
                rating === 'down'
                  ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 shadow-inner'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              aria-label="Mark as inaccurate"
              aria-pressed={rating === 'down'}
            >
              <i className="fa-solid fa-thumbs-down text-xl" aria-hidden="true"></i>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-2">
            <label htmlFor="feedback-comment" className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              Additional Comments (Optional)
            </label>
            <textarea
              id="feedback-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              disabled={!!existingFeedback}
              placeholder={existingFeedback ? "No additional comments" : "Tell us more about what you expected..."}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 text-sm outline-none focus:border-indigo-600 dark:focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/20 transition-all text-slate-800 dark:text-slate-200 resize-none h-24"
            />
          </div>
          
          {!existingFeedback ? (
            <button
              type="submit"
              disabled={!rating}
              className={`w-full py-3 rounded-2xl font-bold transition-all focus:ring-4 focus:ring-indigo-500/50 outline-none ${
                !rating
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200 dark:shadow-none'
              }`}
            >
              Submit Feedback
            </button>
          ) : (
            <div 
              aria-live="polite"
              className="flex items-center justify-center gap-2 p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-100 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold text-sm"
            >
              <i className="fa-solid fa-check-circle" aria-hidden="true"></i>
              Thank you for your feedback!
            </div>
          )}
        </form>
      </section>
    </article>
  );
};

export default AnalysisView;
