import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { analyzeTextEmotion } from './services/geminiService';
import { AnalysisResult, EmotionType, DEFAULT_EMOTION_COLORS, Feedback } from './types';
import AnalysisView from './components/AnalysisView';

// Helper to determine text color (black/white) based on background hex
export const getContrastColor = (hexcolor: string) => {
  if (!hexcolor) return 'white';
  const hex = hexcolor.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return (yiq >= 128) ? 'black' : 'white';
};

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

type SortOption = 'date-desc' | 'date-asc' | 'conf-desc' | 'conf-asc';
type DateFilter = 'all' | 'today' | 'week';
type Theme = 'light' | 'dark';

/**
 * Sub-component for individual history cards
 */
const HistoryCard: React.FC<{ 
  item: AnalysisResult; 
  onLoad: (item: AnalysisResult) => void; 
  colorMap: Record<string, string>;
  hasFeedback?: boolean;
}> = ({ item, onLoad, colorMap, hasFeedback }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onLoad(item);
    }
  };

  const primaryColor = colorMap[item.primaryEmotion] || '#94a3b8';
  const textColor = getContrastColor(primaryColor);
  const confidencePercent = Math.round(item.confidence * 100);

  // Dynamic confidence styling
  const getConfStyle = (val: number) => {
    if (val >= 85) return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20';
    if (val >= 60) return 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 border-amber-200 dark:border-amber-500/20';
    return 'bg-slate-100 text-slate-700 dark:bg-slate-500/10 dark:text-slate-400 border-slate-200 dark:border-slate-500/20';
  };

  return (
    <div 
      role="button"
      tabIndex={0}
      aria-label={`Analysis result for: ${item.text.substring(0, 30)}... Result: ${item.primaryEmotion}`}
      onClick={() => onLoad(item)}
      onKeyDown={handleKeyDown}
      className="group relative bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200/60 dark:border-slate-800/60 shadow-sm hover:shadow-2xl hover:shadow-indigo-500/10 hover:border-indigo-400/40 dark:hover:border-indigo-500/40 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/50"
    >
      {/* Visual Accent Bar */}
      <div 
        className="absolute top-0 left-0 w-full h-1.5 transition-opacity duration-300 opacity-20 group-hover:opacity-100"
        style={{ backgroundColor: primaryColor }}
      />

      {item.isSaved && (
        <div 
          className="absolute top-0 right-10 w-8 h-10 bg-indigo-600 flex items-center justify-center rounded-b-lg shadow-md z-10 animate-in slide-in-from-top-4 duration-500"
          title="Explicitly Saved to Vault"
        >
          <i className="fa-solid fa-bookmark text-white text-xs"></i>
        </div>
      )}

      <div className="p-7">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5 mb-5">
          <div className="flex items-center gap-4">
            <div 
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-lg shadow-black/5 ring-4 ring-offset-2 dark:ring-offset-slate-900 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3"
              style={{ backgroundColor: primaryColor, color: textColor }}
              aria-hidden="true"
            >
              {item.primaryEmotion === 'Joy' && '😊'}
              {item.primaryEmotion === 'Sadness' && '😢'}
              {item.primaryEmotion === 'Anger' && '😠'}
              {item.primaryEmotion === 'Fear' && '😨'}
              {item.primaryEmotion === 'Surprise' && '😲'}
              {item.primaryEmotion === 'Disgust' && '🤢'}
              {item.primaryEmotion === 'Neutral' && '😐'}
            </div>
            
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-xl font-black transition-colors duration-500" style={{ color: primaryColor }}>
                  {item.primaryEmotion}
                </h4>
                {hasFeedback && (
                  <span className="text-[9px] bg-indigo-600 text-white px-2 py-0.5 rounded-full uppercase font-black tracking-widest shadow-sm">
                    Verified
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                <span>{new Date(item.timestamp).toLocaleDateString()}</span>
                <span className="opacity-30">•</span>
                <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">{item.language}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
             <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${getConfStyle(confidencePercent)}`}>
               <div className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
               {confidencePercent}%
             </div>
             
             <button
              onClick={(e) => {
                e.stopPropagation();
                setIsExpanded(!isExpanded);
              }}
              aria-expanded={isExpanded}
              aria-label={isExpanded ? "Hide AI Insights" : "Show AI Insights"}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                isExpanded 
                  ? 'bg-indigo-600 text-white shadow-lg rotate-180' 
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <i className={`fa-solid ${isExpanded ? 'fa-chevron-down' : 'fa-lightbulb'}`}></i>
            </button>
          </div>
        </div>
        
        <div className="relative">
          <div className="p-4 bg-slate-50 dark:bg-slate-950/50 rounded-2xl border border-slate-100 dark:border-slate-800/50 group-hover:border-indigo-100 dark:group-hover:border-indigo-900/30 transition-all duration-300">
            <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed italic line-clamp-2">
              "{item.text}"
            </p>
          </div>

          {isExpanded && (
            <div className="mt-4 p-5 bg-indigo-50/40 dark:bg-indigo-900/10 rounded-2xl border border-indigo-100/50 dark:border-indigo-800/30 animate-in fade-in slide-in-from-top-4 duration-500 ease-out">
              <h5 className="text-[10px] font-black text-indigo-700 dark:text-indigo-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <i className="fa-solid fa-wand-magic-sparkles"></i>
                AI Reasoning Breakdown
              </h5>
              <p className="text-slate-800 dark:text-slate-200 text-xs leading-relaxed font-medium">
                {item.explanation}
              </p>
            </div>
          )}
        </div>

        <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex -space-x-1.5 overflow-hidden">
             {item.emotions.slice(0, 3).map((e, idx) => (
               <div 
                 key={idx} 
                 className="w-5 h-5 rounded-full border-2 border-white dark:border-slate-900" 
                 style={{ backgroundColor: e.color }}
                 title={`${e.emotion}: ${(e.score * 100).toFixed(0)}%`}
               />
             ))}
             {item.emotions.length > 3 && (
               <div className="w-5 h-5 rounded-full border-2 border-white dark:border-slate-900 bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-[8px] font-black text-slate-500">
                 +{item.emotions.length - 3}
               </div>
             )}
          </div>
          
          <div className="flex items-center gap-2 text-[11px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest group-hover:translate-x-1 transition-transform">
            <span>View Deep Dive</span>
            <i className="fa-solid fa-arrow-right-long transition-transform duration-300 group-hover:translate-x-1"></i>
          </div>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isPendingAuto, setIsPendingAuto] = useState(false);
  const [currentResult, setCurrentResult] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [feedbackStore, setFeedbackStore] = useState<Record<string, Feedback>>({});
  const [error, setError] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const lastAnalyzedText = useRef<string>('');
  const timerRef = useRef<number | null>(null);

  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('sentient_theme') as Theme) || 'light');
  const [showSettings, setShowSettings] = useState(false);
  const [emotionColors, setEmotionColors] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem('sentient_colors');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return DEFAULT_EMOTION_COLORS; }
    }
    return DEFAULT_EMOTION_COLORS;
  });

  const [filterEmotion, setFilterEmotion] = useState<string>('all');
  const [filterLanguage, setFilterLanguage] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<DateFilter>('all');
  const [filterSavedOnly, setFilterSavedOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    localStorage.setItem('sentient_theme', theme);
  }, [theme]);

  useEffect(() => {
    const savedHistory = localStorage.getItem('sentient_history');
    if (savedHistory) {
      try { setHistory(JSON.parse(savedHistory)); } catch (e) { console.error(e); }
    }
    const savedFeedback = localStorage.getItem('sentient_feedback');
    if (savedFeedback) {
      try { setFeedbackStore(JSON.parse(savedFeedback)); } catch (e) { console.error(e); }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('sentient_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('sentient_colors', JSON.stringify(emotionColors));
  }, [emotionColors]);

  useEffect(() => {
    localStorage.setItem('sentient_feedback', JSON.stringify(feedbackStore));
  }, [feedbackStore]);

  // Focus trap logic for modal
  useEffect(() => {
    if (showSettings) {
      modalRef.current?.focus();
    }
  }, [showSettings]);

  const filteredHistory = useMemo(() => {
    let result = [...history];
    if (filterEmotion !== 'all') result = result.filter(item => item.primaryEmotion === filterEmotion);
    if (filterLanguage !== 'all') result = result.filter(item => item.language.toUpperCase() === filterLanguage);
    if (filterSavedOnly) result = result.filter(item => item.isSaved);
    if (filterDate !== 'all') {
      const now = Date.now();
      const oneDay = 24 * 60 * 60 * 1000;
      const oneWeek = 7 * oneDay;
      result = result.filter(item => {
        if (filterDate === 'today') return now - item.timestamp < oneDay;
        if (filterDate === 'week') return now - item.timestamp < oneWeek;
        return true;
      });
    }
    result.sort((a, b) => {
      switch (sortBy) {
        case 'date-desc': return b.timestamp - a.timestamp;
        case 'date-asc': return a.timestamp - b.timestamp;
        case 'conf-desc': return b.confidence - a.confidence;
        case 'conf-asc': return a.confidence - b.confidence;
        default: return 0;
      }
    });
    return result;
  }, [history, filterEmotion, filterLanguage, filterDate, filterSavedOnly, sortBy]);

  const handleAnalyze = useCallback(async (textToAnalyze: string) => {
    const trimmed = textToAnalyze.trim();
    if (!trimmed || trimmed === lastAnalyzedText.current) return;
    
    setIsAnalyzing(true);
    setIsPendingAuto(false);
    setError(null);
    lastAnalyzedText.current = trimmed;

    try {
      const result = await analyzeTextEmotion(trimmed);
      setCurrentResult(result);
      setHistory(prev => [result, ...prev].slice(0, 50));
      // Optionally clear input if it was a manual click, but for auto-analysis we keep the text
    } catch (err: any) {
      setError(err.message || 'Failed to analyze text.');
      lastAnalyzedText.current = ''; // Allow retry
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  // Debounce logic for auto-analysis
  useEffect(() => {
    const trimmed = inputText.trim();
    
    // Clear existing timer on every keystroke
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    // Only set timer if there's enough text and it's different from last analyzed
    if (trimmed.length >= 5 && trimmed !== lastAnalyzedText.current && !isAnalyzing) {
      setIsPendingAuto(true);
      timerRef.current = window.setTimeout(() => {
        handleAnalyze(inputText);
      }, 1200);
    } else {
      setIsPendingAuto(false);
    }

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [inputText, isAnalyzing, handleAnalyze]);

  const handleToggleSave = (id: string) => {
    setHistory(prev => prev.map(item => 
      item.id === id ? { ...item, isSaved: true } : item
    ));
    if (currentResult?.id === id) {
      setCurrentResult({ ...currentResult, isSaved: true });
    }
  };

  const updateColor = (emotion: string, color: string) => {
    setEmotionColors(prev => ({ ...prev, [emotion]: color }));
  };

  const handleResetColors = () => {
    if (window.confirm('Reset all emotion colors to system defaults?')) {
      setEmotionColors(DEFAULT_EMOTION_COLORS);
    }
  };

  return (
    <div className="min-h-screen pb-20 bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <nav className="sticky top-0 z-50 glass dark:dark-glass border-b border-slate-200 dark:border-slate-800" role="navigation" aria-label="Main Navigation">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 w-8 h-8 rounded-lg flex items-center justify-center" aria-hidden="true">
              <i className="fa-solid fa-brain text-white text-sm"></i>
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 to-purple-700 dark:from-indigo-400 dark:to-purple-400">
              Sentient
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button 
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} 
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-all text-slate-600 dark:text-slate-400 focus:ring-2 focus:ring-indigo-500"
            >
              <i className={`fa-solid ${theme === 'light' ? 'fa-moon' : 'fa-sun'} text-lg`}></i>
            </button>
            <button 
              onClick={() => setShowSettings(true)} 
              aria-label="Open Appearance Settings"
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-all text-slate-600 dark:text-slate-400 focus:ring-2 focus:ring-indigo-500"
            >
              <i className="fa-solid fa-palette text-lg"></i>
            </button>
            <button 
              onClick={() => window.scrollTo({ top: document.getElementById('history-section')?.offsetTop, behavior: 'smooth' })} 
              aria-label={`View your analysis vault with ${history.length} items`}
              className="px-4 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-full hover:bg-slate-800 dark:hover:bg-white transition-all text-xs font-bold focus:ring-2 focus:ring-indigo-500"
            >
              Vault ({history.length})
            </button>
          </div>
        </div>
      </nav>

      {/* Settings Modal */}
      {showSettings && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-title"
        >
          <div 
            ref={modalRef}
            tabIndex={-1}
            className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl p-8 border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-300 overflow-hidden flex flex-col max-h-[90vh] outline-none"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 id="settings-title" className="text-2xl font-black text-slate-900 dark:text-white">Appearance</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Personalize your emotional landscape.</p>
              </div>
              <button 
                onClick={() => setShowSettings(false)} 
                aria-label="Close settings"
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-all focus:ring-2 focus:ring-indigo-500"
              >
                <i className="fa-solid fa-xmark text-lg"></i>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-8 pr-2 custom-scrollbar">
              <div className="p-6 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Live Theme Preview</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[EmotionType.JOY, EmotionType.SADNESS].map(e => (
                    <div key={e} className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-3">
                      <div 
                        className="w-12 h-12 rounded-full flex items-center justify-center text-xl transition-colors duration-500 shadow-sm" 
                        style={{ backgroundColor: emotionColors[e], color: getContrastColor(emotionColors[e]) }}
                      >
                        {e === EmotionType.JOY ? '😊' : '😢'}
                      </div>
                      <div>
                        <div className="text-sm font-bold transition-colors duration-500" style={{ color: emotionColors[e] }}>{e}</div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase">Sample Detected</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label="Emotion color pickers">
                {Object.values(EmotionType).map(emotion => (
                  <div key={emotion} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 group hover:border-indigo-200 dark:hover:border-indigo-900 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-lg shadow-sm transition-colors duration-500" style={{ backgroundColor: emotionColors[emotion] }}></div>
                      <label htmlFor={`color-${emotion}`} className="text-sm font-bold text-slate-700 dark:text-slate-300 cursor-pointer">{emotion}</label>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold text-slate-400 group-hover:text-indigo-500 uppercase">{emotionColors[emotion]}</span>
                      <input 
                        id={`color-${emotion}`}
                        type="color" 
                        aria-label={`Pick color for ${emotion}`}
                        value={emotionColors[emotion]}
                        onChange={(e) => updateColor(emotion, e.target.value)}
                        className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-none outline-none overflow-hidden focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-6 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 mt-auto">
              <button onClick={handleResetColors} className="flex-1 px-4 py-3 rounded-xl text-sm font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all focus:ring-2 focus:ring-slate-300">
                Reset to Defaults
              </button>
              <button onClick={() => setShowSettings(false)} className="flex-1 px-4 py-3 rounded-xl text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 dark:shadow-none focus:ring-2 focus:ring-indigo-500">
                Save & Close
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-4xl mx-auto px-4 mt-12" role="main">
        <header className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
            Decode Emotions with <span className="text-indigo-700 dark:text-indigo-400">Precision</span>.
          </h1>
          <p className="text-lg text-slate-700 dark:text-slate-300 max-w-2xl mx-auto">
            Advanced NLP suite for real-time sentiment analysis and emotional nuance detection.
          </p>
        </header>

        <section className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-xl shadow-indigo-100/50 dark:shadow-none border border-slate-200 dark:border-slate-800 mb-10" aria-label="Input Area">
          <div className="relative">
            <label htmlFor="emotion-input" className="sr-only">Enter text for emotional analysis</label>
            <textarea
              id="emotion-input"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type something to analyze..."
              className="w-full min-h-[160px] p-4 text-lg bg-slate-50 dark:bg-slate-950 border-2 border-transparent focus:border-indigo-600 rounded-2xl outline-none transition-all resize-none text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:ring-2 focus:ring-indigo-500/20"
            />
            <div className="absolute bottom-4 right-4 flex items-center gap-3">
              {isPendingAuto && !isAnalyzing && (
                 <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-widest rounded-lg animate-pulse" aria-hidden="true">
                   <i className="fa-solid fa-wand-sparkles"></i>
                   Wait...
                 </div>
              )}
              <button
                onClick={() => handleAnalyze(inputText)}
                disabled={isAnalyzing || !inputText.trim()}
                aria-busy={isAnalyzing}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all shadow-lg focus:ring-4 focus:ring-indigo-500/50 outline-none ${
                  isAnalyzing || !inputText.trim() 
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-600 cursor-not-allowed' 
                  : 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-95'
                }`}
              >
                {isAnalyzing ? (
                  <><i className="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Analyzing...</>
                ) : (
                  <><i className="fa-solid fa-bolt-lightning" aria-hidden="true"></i> Analyze</>
                )}
              </button>
            </div>
          </div>
          <div aria-live="polite" className="mt-2 text-[10px] font-black uppercase tracking-widest flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isAnalyzing && <span className="text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5"><i className="fa-solid fa-circle-notch fa-spin"></i> Processing Neural Pattern</span>}
              {isPendingAuto && !isAnalyzing && <span className="text-slate-400">Auto-analysis pending pause</span>}
              {error && <span className="text-red-600"><i className="fa-solid fa-circle-exclamation mr-1"></i> {error}</span>}
              {!isAnalyzing && !isPendingAuto && !error && <span className="text-slate-400">Ready for detection</span>}
            </div>
            <div className="text-slate-400">
              {inputText.length} Characters
            </div>
          </div>
        </section>

        <section className="min-h-[400px]" aria-live="polite">
          {currentResult ? (
            <AnalysisView 
              result={currentResult} 
              isUpdating={isAnalyzing} 
              colorMap={emotionColors} 
              existingFeedback={feedbackStore[currentResult.id]}
              onSubmitFeedback={(id, fb) => setFeedbackStore(prev => ({ ...prev, [id]: { ...fb, timestamp: Date.now() } }))}
              onSave={handleToggleSave}
            />
          ) : isAnalyzing ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" aria-hidden="true"></div>
              <p className="text-slate-600 dark:text-slate-400 font-bold">Initializing neural analysis...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 opacity-70">
               <div className="p-6 border-2 border-dashed border-slate-300 dark:border-slate-800 rounded-2xl text-center">
                  <i className="fa-solid fa-wand-magic-sparkles text-2xl text-slate-400 dark:text-slate-600 mb-2" aria-hidden="true"></i>
                  <p className="text-sm font-bold text-slate-600 dark:text-slate-400">AI Explanations</p>
               </div>
               <div className="p-6 border-2 border-dashed border-slate-300 dark:border-slate-800 rounded-2xl text-center">
                  <i className="fa-solid fa-chart-line text-2xl text-slate-400 dark:text-slate-600 mb-2" aria-hidden="true"></i>
                  <p className="text-sm font-bold text-slate-600 dark:text-slate-400">Nuanced Scores</p>
               </div>
               <div className="p-6 border-2 border-dashed border-slate-300 dark:border-slate-800 rounded-2xl text-center">
                  <i className="fa-solid fa-clock-rotate-left text-2xl text-slate-400 dark:text-slate-600 mb-2" aria-hidden="true"></i>
                  <p className="text-sm font-bold text-slate-600 dark:text-slate-400">Full History</p>
               </div>
            </div>
          )}
        </section>

        {history.length > 0 && (
          <section id="history-section" className="mt-24 border-t border-slate-200 dark:border-slate-800 pt-12" aria-labelledby="history-title">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
              <div className="flex items-center gap-3">
                <h2 id="history-title" className="text-2xl font-bold text-slate-900 dark:text-white">Analysis Vault</h2>
                <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-black shadow-sm" aria-label={`${filteredHistory.length} results found`}>
                  {filteredHistory.length}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                {filteredHistory.length !== history.length && (
                   <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-2 animate-in fade-in duration-300">
                     Showing {filteredHistory.length} of {history.length}
                   </span>
                )}
                <button 
                  onClick={() => setFilterSavedOnly(!filterSavedOnly)}
                  className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all focus:ring-2 focus:ring-indigo-500 ${
                    filterSavedOnly ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <i className={`fa-solid ${filterSavedOnly ? 'fa-bookmark' : 'fa-list-ul'}`}></i>
                  {filterSavedOnly ? 'Show All' : 'Show Saved'}
                </button>
                <button 
                  onClick={() => setShowFilters(!showFilters)}
                  aria-expanded={showFilters}
                  aria-controls="filter-controls"
                  className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all focus:ring-2 focus:ring-indigo-500 ${
                    showFilters ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400' : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <i className="fa-solid fa-filter"></i>
                  Sort & Filter
                </button>
              </div>
            </div>

            {showFilters && (
              <div id="filter-controls" className="mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm animate-in fade-in slide-in-from-top-4 duration-300">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Emotion</label>
                  <select 
                    value={filterEmotion}
                    onChange={(e) => setFilterEmotion(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="all">All Emotions</option>
                    {Object.values(EmotionType).map(e => <option key={e} value={e}>{e}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Language</label>
                  <select 
                    value={filterLanguage}
                    onChange={(e) => setFilterLanguage(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="all">All Languages</option>
                    <option value="ENGLISH">English</option>
                    <option value="SPANISH">Spanish</option>
                    <option value="FRENCH">French</option>
                    <option value="GERMAN">German</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Timeframe</label>
                  <select 
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value as DateFilter)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="all">All Time</option>
                    <option value="today">Today Only</option>
                    <option value="week">This Week</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Sort By</label>
                  <select 
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="date-desc">Newest First</option>
                    <option value="date-asc">Oldest First</option>
                    <option value="conf-desc">Highest Confidence</option>
                    <option value="conf-asc">Lowest Confidence</option>
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6">
              {filteredHistory.length > 0 ? (
                filteredHistory.map((item) => (
                  <HistoryCard 
                    key={item.id} 
                    item={item} 
                    onLoad={(res) => { setCurrentResult(res); window.scrollTo({ top: 0, behavior: 'smooth' }); }} 
                    colorMap={emotionColors}
                    hasFeedback={!!feedbackStore[item.id]}
                  />
                ))
              ) : (
                <div className="py-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl">
                  <p className="text-slate-500 font-bold">No results match your current filters.</p>
                  <button 
                    onClick={() => { setFilterEmotion('all'); setFilterLanguage('all'); setFilterDate('all'); setFilterSavedOnly(false); }}
                    className="mt-4 text-indigo-600 font-bold hover:underline"
                  >
                    Clear all filters
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default App;