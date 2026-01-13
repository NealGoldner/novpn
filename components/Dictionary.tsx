
import React, { useState, useRef } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { DictionaryEntry } from '../types';

interface DictionaryProps {
  entries: DictionaryEntry[];
  onAddEntry?: (entry: DictionaryEntry) => void;
}

const Dictionary: React.FC<DictionaryProps> = ({ entries, onAddEntry }) => {
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTranslate = async (text: string) => {
    if (!text.trim()) return;
    setIsSearching(true);
    setError(null);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Translate and provide dictionary details for: "${text}". If it's Chinese, provide English. If it's English, provide Chinese.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              word: { type: Type.STRING },
              phonetic: { type: Type.STRING },
              definition: { type: Type.STRING },
              chinese: { type: Type.STRING },
              example: { type: Type.STRING }
            },
            required: ["word", "phonetic", "definition", "chinese", "example"]
          }
        }
      });

      const result = JSON.parse(response.text || '{}');
      if (result.word && onAddEntry) {
        onAddEntry({
          ...result,
          timestamp: Date.now()
        });
        setQuery('');
      }
    } catch (err) {
      console.error(err);
      setError('查询失败，请稍后再试');
    } finally {
      setIsSearching(false);
    }
  };

  const startVoiceSearch = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('您的浏览器不支持语音识别功能');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'zh-CN'; // 默认支持中文，识别英文也很快
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => {
      setIsListening(false);
      setError('语音识别出错');
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setQuery(transcript);
      handleTranslate(transcript);
    };

    recognition.start();
  };

  return (
    <div className="bg-white/70 backdrop-blur-md border border-[#e2eee2] rounded-[32px] p-5 h-full flex flex-col shadow-sm transition-all overflow-hidden">
      {/* 搜索/翻译栏 */}
      <div className="mb-6 space-y-2">
        <div className="relative flex items-center group">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleTranslate(query)}
            placeholder="输入中英文查询..."
            className="w-full bg-white border-2 border-[#f1f7f1] group-hover:border-[#e2eee2] focus:border-[#4a7c59] rounded-2xl py-3 pl-4 pr-24 text-sm font-bold transition-all outline-none placeholder:text-[#4a7c59]/30"
          />
          <div className="absolute right-2 flex items-center gap-1">
            <button
              onClick={startVoiceSearch}
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${isListening ? 'bg-rose-500 text-white animate-pulse' : 'bg-[#f1f7f1] text-[#4a7c59] hover:bg-[#e2eee2]'}`}
              title="语音输入"
            >
              <i className={`fas ${isListening ? 'fa-ellipsis-h' : 'fa-microphone'}`}></i>
            </button>
            <button
              onClick={() => handleTranslate(query)}
              disabled={isSearching || !query.trim()}
              className="w-8 h-8 rounded-xl bg-[#4a7c59] text-white flex items-center justify-center hover:bg-[#3d664a] transition-all disabled:opacity-30"
            >
              {isSearching ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-search text-xs"></i>}
            </button>
          </div>
        </div>
        {error && <p className="text-[10px] text-rose-500 font-bold px-2">{error}</p>}
        {isListening && <p className="text-[10px] text-rose-500 font-black animate-pulse px-2">正在聆听中...</p>}
      </div>

      <div className="flex items-center justify-between mb-4 px-2">
        <h3 className="text-[10px] font-black text-[#4a7c59] uppercase tracking-widest flex items-center gap-2">
          <i className="fas fa-swatchbook"></i>
          智能词典库
        </h3>
        <span className="text-[10px] bg-[#4a7c59]/10 text-[#4a7c59] px-2 py-0.5 rounded-full font-bold">{entries.length} 词汇</span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-1">
        {entries.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-center opacity-40">
            <i className="fas fa-book-open text-3xl mb-3 text-[#4a7c59]"></i>
            <p className="text-xs font-bold leading-relaxed">对话生词或主动查询<br/>会在这里自动出现</p>
          </div>
        ) : (
          [...entries].reverse().map((entry, idx) => (
            <div key={idx} className="bg-white border border-[#f1f7f1] p-4 rounded-2xl shadow-sm animate-fadeIn hover:shadow-md transition-shadow group">
              <div className="flex justify-between items-start mb-1">
                <span className="font-extrabold text-[#2d3a2d] text-base group-hover:text-[#4a7c59] transition-colors">{entry.word}</span>
                <span className="text-[10px] font-medium text-[#4a7c59]/60 italic bg-[#f1f7f1] px-2 py-0.5 rounded-md">/{entry.phonetic}/</span>
              </div>
              <p className="text-xs font-black text-[#4a7c59] mb-1">{entry.chinese}</p>
              <p className="text-[11px] text-[#2d3a2d]/60 leading-relaxed mb-3">{entry.definition}</p>
              <div className="bg-[#f1f7f1]/50 p-3 rounded-xl text-[10px] text-[#4a7c59] italic leading-snug border-l-4 border-[#4a7c59]/20">
                <i className="fas fa-quote-left text-[8px] mr-1 opacity-30"></i>
                {entry.example}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Dictionary;
