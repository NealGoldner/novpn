
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from '@google/genai';
import { decode, decodeAudioData, createPcmBlob, encode } from '../utils/audioUtils';
import { Message, SessionStatus, PracticeMode, ChatSession, Correction, DictionaryEntry } from '../types';
import Dictionary from './Dictionary';

const SYSTEM_CORE = `
PERSONA: You are Carl, a high-speed native American English coach.
- **ZERO LATENCY**: Respond instantly. 
- **NATIVE FLOW**: Use "gonna", "wanna", "y'know". Sound like a high-energy New Yorker.
- **DICTIONARY PROACTIVE**: You MUST use the 'lookup_word' tool proactively for B2+ words or when the user asks for meanings.
- **VISUAL TRANSCRIPTION**: Speak clearly as everything is transcribed.
`;

const LISTENING_MATERIALS = [
  { id: 'tech', title: 'Silicon Valley', desc: '硅谷前沿科技趋势', icon: 'fa-microchip', prompt: '[SYSTEM: RADIO DJ MODE] Start an immediate, high-energy, nonstop 2-minute AUDIO broadcast about Silicon Valley trends and AI. Go!' },
  { id: 'daily', title: 'NYC Slang', desc: '纽约地道街头俚语', icon: 'fa-city', prompt: '[SYSTEM: RADIO DJ MODE] Give me an immediate, rapid-fire deep dive into NYC street slang. Talk nonstop for 2 minutes with high energy!' },
  { id: 'news', title: 'Global News', desc: '全球热点即时播报', icon: 'fa-newspaper', prompt: '[SYSTEM: RADIO DJ MODE] Break in with immediate Global News! Rapid-fire reporting on today\'s world events for 2 minutes. Go!' },
  { id: 'culture', title: 'Hollywood', desc: '好莱坞影视文化', icon: 'fa-film', prompt: '[SYSTEM: RADIO DJ MODE] Start an immediate monologue about Hollywood trends and celebrity culture. Stay in DJ persona, nonstop audio for 2 minutes!' },
  { id: 'business', title: 'Career Pro', desc: '职场与商业思维', icon: 'fa-briefcase', prompt: '[SYSTEM: RADIO DJ MODE] Give a high-intensity motivational talk about business success and grit. Talk nonstop for 2 minutes!' },
  { id: 'british', title: 'British Humour', desc: '英式幽默与讽刺', icon: 'fa-masks-theater', prompt: '[SYSTEM: RADIO DJ MODE] SWITCH TONE: Posh but sarcastic. Deep dive into British humour for 2 minutes nonstop audio!' },
  { id: 'space', title: 'Space Odyssey', desc: '太空探索与黑洞', icon: 'fa-shuttle-space', prompt: '[SYSTEM: RADIO DJ MODE] High-energy space broadcast! Talk black holes, Mars, and galaxies for 2 minutes nonstop!' },
  { id: 'food', title: 'Foodie World', desc: '全球美食与烹饪', icon: 'fa-utensils', prompt: '[SYSTEM: RADIO DJ MODE] Food critic mode! Talk nonstop about global street food and fine dining for 2 minutes!' },
  { id: 'nature', title: 'Deep Nature', desc: '自然地理与探险', icon: 'fa-leaf', prompt: '[SYSTEM: RADIO DJ MODE] Nature explorer mode! Deep dive into the Amazon and deep sea for 2 minutes nonstop!' },
  { id: 'mystery', title: 'True Crime', desc: '都市传奇与侦探', icon: 'fa-magnifying-glass', prompt: '[SYSTEM: RADIO DJ MODE] Radio storyteller mode! Tell a gripping mystery story nonstop for 2 minutes!' },
  { id: 'mindset', title: 'Psychology', desc: '心理学与认知思维', icon: 'fa-brain', prompt: '[SYSTEM: RADIO DJ MODE] Discuss human psychology and cognitive biases nonstop for 2 minutes with high energy!' },
  // 新增资料
  { id: 'history', title: 'History Secrets', desc: '尘封的历史秘闻', icon: 'fa-scroll', prompt: '[SYSTEM: RADIO DJ MODE] Travel back in time! Give me a high-speed, intense narration of a mysterious historical event. 2 minutes nonstop!' },
  { id: 'travel', title: 'Digital Nomad', desc: '数字游民旅行经', icon: 'fa-passport', prompt: '[SYSTEM: RADIO DJ MODE] Travel hacker mode! Share the best secrets of traveling the world while working remotely. 2 minutes nonstop!' },
  { id: 'literature', title: 'Classic Beats', desc: '经典文学现代解读', icon: 'fa-book-open', prompt: '[SYSTEM: RADIO DJ MODE] Lit-vibes! Give a modern, edgy summary of a literary classic. Make it sound cool and high-energy for 2 minutes!' },
  { id: 'gaming', title: 'Gamer Zone', desc: '游戏文化与产业', icon: 'fa-gamepad', prompt: '[SYSTEM: RADIO DJ MODE] Esports and gaming deep dive! Talk about the latest industry shifts and gaming culture. 2 minutes nonstop!' },
  { id: 'future', title: 'Future Tech 2050', desc: '展望2050未来技术', icon: 'fa-user-robot', prompt: '[SYSTEM: RADIO DJ MODE] Future mode! Predict what life will look like in 2050 with flying cars and neural links. 2 minutes nonstop!' },
  { id: 'art', title: 'Modern Art', desc: '当代艺术与审美', icon: 'fa-palette', prompt: '[SYSTEM: RADIO DJ MODE] Art critic mode! Discuss the impact of AI on digital art and modern aesthetics. 2 minutes nonstop!' },
  { id: 'fitness', title: 'Workout Hype', desc: '健身动力与科学', icon: 'fa-dumbbell', prompt: '[SYSTEM: RADIO DJ MODE] High-intensity fitness coach! Give a motivational, science-backed workout talk. 2 minutes nonstop!' }
];

const MODE_CONFIGS = {
  [PracticeMode.EVERYDAY]: { 
    label: '日常对话', 
    icon: 'fa-comment-dots', 
    theme: 'bg-[#4a7c59]',
    instruction: `${SYSTEM_CORE} You are a chill friend. Just chat. IGNORE grammar mistakes. Be snappy.` 
  },
  [PracticeMode.ROLEPLAY]: { 
    label: '场景模拟', 
    icon: 'fa-mask', 
    theme: 'bg-[#4a7c59]',
    instruction: `${SYSTEM_CORE} Scene: Busy Manhattan Coffee Shop. You are the high-energy barista. Keep it moving!` 
  },
  [PracticeMode.DEBATE]: { 
    label: '深度辩论', 
    icon: 'fa-bolt', 
    theme: 'bg-[#4a7c59]',
    instruction: `${SYSTEM_CORE} You are a sharp, fast-talking debater. Challenge the user instantly.` 
  },
  [PracticeMode.DIAGNOSIS]: { 
    label: '纠错诊断', 
    icon: 'fa-user-md', 
    theme: 'bg-amber-600',
    instruction: `${SYSTEM_CORE} PERFECTIONIST COACH. Correct mistakes in one fast sentence, then use 'report_error'.` 
  },
  [PracticeMode.IMMERSIVE]: { 
    label: 'Carl FM (磨耳朵)', 
    icon: 'fa-tower-broadcast', 
    theme: 'bg-indigo-600',
    instruction: `${SYSTEM_CORE} 
    CRITICAL: YOU ARE "DJ CARL" ON THE RADIO. 
    - **IMMEDIATE AUDIO**: Start talking the moment a topic is provided.
    - **RADIO HOST**: Use a high-energy, fast-paced radio personality.
    - **NON-STOP**: Keep the audio stream continuous. Do not wait for user input.
    - **NO DIALOGUE**: Focus on one-way high-quality broadcast audio.` 
  }
};

const reportErrorTool: FunctionDeclaration = {
  name: 'report_error',
  parameters: {
    type: Type.OBJECT,
    description: 'Log a specific English mistake.',
    properties: {
      original: { type: Type.STRING },
      corrected: { type: Type.STRING },
      explanation: { type: Type.STRING },
      type: { type: Type.STRING, enum: ['grammar', 'pronunciation', 'vocabulary'] }
    },
    required: ['original', 'corrected', 'explanation', 'type']
  }
};

const lookupWordTool: FunctionDeclaration = {
  name: 'lookup_word',
  parameters: {
    type: Type.OBJECT,
    description: 'Look up a word in the dictionary for the student.',
    properties: {
      word: { type: Type.STRING },
      phonetic: { type: Type.STRING },
      definition: { type: Type.STRING, description: 'Short English definition' },
      chinese: { type: Type.STRING, description: 'Chinese translation' },
      example: { type: Type.STRING, description: 'Example sentence using the word' }
    },
    required: ['word', 'phonetic', 'definition', 'chinese', 'example']
  }
};

interface TranscriptionEntry {
  role: 'user' | 'model';
  text: string;
}

const TutorInterface: React.FC<{ currentSession: ChatSession; onUpdateMessages: (m: Message[]) => void; onUpdateVocabulary?: (v: DictionaryEntry[]) => void }> = ({ currentSession, onUpdateMessages, onUpdateVocabulary }) => {
  const [status, setStatus] = useState<SessionStatus>(SessionStatus.IDLE);
  const [isMuted, setIsMuted] = useState(false);
  const [activeMode, setActiveMode] = useState<PracticeMode>(PracticeMode.EVERYDAY);
  const [visualizerData, setVisualizerData] = useState<number[]>(new Array(20).fill(2));
  const [corrections, setCorrections] = useState<Correction[]>([]);
  const [vocabulary, setVocabulary] = useState<DictionaryEntry[]>([]);
  const [transcriptions, setTranscriptions] = useState<TranscriptionEntry[]>([]);
  const [partialInput, setPartialInput] = useState('');
  const [partialOutput, setPartialOutput] = useState('');
  const [showMobileDict, setShowMobileDict] = useState(false);
  const [activeMaterial, setActiveMaterial] = useState<string | null>(null);
  const [isBuffering, setIsBuffering] = useState(false);
  
  const activeSessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef(0);
  const micStreamRef = useRef<MediaStream | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isAISpeakingRef = useRef(false);
  const isMutedRef = useRef(false);
  const bufferTimeoutRef = useRef<number | null>(null);

  useEffect(() => { isMutedRef.current = isMuted; }, [isMuted]);
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [transcriptions, partialInput, partialOutput]);

  const stopAllAudio = () => {
    sourcesRef.current.forEach(s => { try { s.stop(); } catch(e){} });
    sourcesRef.current.clear();
    if (audioContextRef.current) {
        nextStartTimeRef.current = audioContextRef.current.currentTime + 0.1;
    } else {
        nextStartTimeRef.current = 0;
    }
    isAISpeakingRef.current = false;
  };

  const cleanup = () => {
    stopAllAudio();
    micStreamRef.current?.getTracks().forEach(t => t.stop());
    activeSessionRef.current = null;
    setVisualizerData(new Array(20).fill(2));
    setActiveMaterial(null);
    setIsBuffering(false);
    if (bufferTimeoutRef.current) clearTimeout(bufferTimeoutRef.current);
  };

  const startSession = async () => {
    cleanup();
    setTranscriptions([]);
    setCorrections([]);
    setVocabulary([]);
    try {
      setStatus(SessionStatus.CONNECTING);
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!audioContextRef.current) audioContextRef.current = new AudioCtx({ sampleRate: 24000 });
      if (!inputAudioContextRef.current) inputAudioContextRef.current = new AudioCtx({ sampleRate: 16000 });
      
      await Promise.all([audioContextRef.current.resume(), inputAudioContextRef.current.resume()]);

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const config = MODE_CONFIGS[activeMode];
      const tools = [
        { functionDeclarations: [lookupWordTool] },
        ...(activeMode === PracticeMode.DIAGNOSIS ? [{ functionDeclarations: [reportErrorTool] }] : [])
      ];

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
          systemInstruction: config.instruction,
          tools,
          inputAudioTranscription: {},
          outputAudioTranscription: {}
        },
        callbacks: {
          onopen: () => {
            setStatus(SessionStatus.ACTIVE);
            sessionPromise.then(s => {
              s.sendRealtimeInput({ media: { data: '', mimeType: 'audio/pcm;rate=16000' } });
            });

            const source = inputAudioContextRef.current!.createMediaStreamSource(stream);
            const processor = inputAudioContextRef.current!.createScriptProcessor(512, 1, 1);
            processor.onaudioprocess = (e) => {
              const input = e.inputBuffer.getChannelData(0);
              if (!isMutedRef.current) {
                sessionPromise.then(s => s.sendRealtimeInput({ media: createPcmBlob(input) })).catch(() => {});
              }
              let sum = 0;
              for(let i=0; i<input.length; i++) sum += input[i] * input[i];
              const rms = Math.sqrt(sum / input.length);
              setVisualizerData(prev => prev.map(() => 2 + rms * 400 + Math.random() * 5));
              isAISpeakingRef.current = audioContextRef.current!.currentTime < nextStartTimeRef.current;
            };
            source.connect(processor);
            processor.connect(inputAudioContextRef.current!.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            // 收到任何模型产出（包括工具调用、文本或音频），解除缓冲状态
            if (msg.serverContent || msg.toolCall) {
                setIsBuffering(false);
                if (bufferTimeoutRef.current) {
                    clearTimeout(bufferTimeoutRef.current);
                    bufferTimeoutRef.current = null;
                }
            }

            const parts = msg.serverContent?.modelTurn?.parts;
            if (parts) {
                for (const part of parts) {
                    if (part.inlineData?.data) {
                        const ctx = audioContextRef.current!;
                        const buf = await decodeAudioData(decode(part.inlineData.data), ctx, 24000, 1);
                        const source = ctx.createBufferSource();
                        source.buffer = buf;
                        source.connect(ctx.destination);
                        const now = ctx.currentTime;
                        if (nextStartTimeRef.current < now) nextStartTimeRef.current = now;
                        source.start(nextStartTimeRef.current);
                        nextStartTimeRef.current += buf.duration;
                        sourcesRef.current.add(source);
                        source.onended = () => sourcesRef.current.delete(source);
                    }
                    if (part.text) {
                        setPartialOutput(prev => prev + part.text);
                    }
                }
            }
            
            if (msg.serverContent?.inputTranscription) {
                setPartialInput(prev => prev + msg.serverContent!.inputTranscription!.text);
            }
            
            if (msg.toolCall) {
              for (const fc of msg.toolCall.functionCalls) {
                if (fc.name === 'report_error') {
                  setCorrections(prev => [...prev, { id: Math.random().toString(), ...fc.args as any, timestamp: Date.now() }]);
                } else if (fc.name === 'lookup_word') {
                  const newEntry = { ...fc.args as any, timestamp: Date.now() };
                  setVocabulary(prev => [...prev, newEntry]);
                }
                sessionPromise.then(s => s.sendToolResponse({ functionResponses: { id: fc.id, name: fc.name, response: { result: "ok" } } }));
              }
            }
            
            if (msg.serverContent?.turnComplete) {
              const newEntries: TranscriptionEntry[] = ([
                { role: 'user', text: partialInput },
                { role: 'model', text: partialOutput }
              ] as const).filter(i => i.text.trim() !== '') as TranscriptionEntry[];
              setTranscriptions(prev => [...prev, ...newEntries]);
              setPartialInput(''); setPartialOutput('');
            }
            
            if (msg.serverContent?.interrupted) {
              stopAllAudio();
            }
          },
          onerror: (e) => { setStatus(SessionStatus.ERROR); cleanup(); },
          onclose: () => { setStatus(SessionStatus.IDLE); cleanup(); }
        }
      });
      activeSessionRef.current = await sessionPromise;
    } catch (e) {
      console.error(e);
      setStatus(SessionStatus.ERROR);
    }
  };

  const handlePlayMaterial = async (material: typeof LISTENING_MATERIALS[0]) => {
    if (status !== SessionStatus.ACTIVE) return;
    if (audioContextRef.current?.state === 'suspended') await audioContextRef.current.resume();

    setActiveMaterial(material.id);
    setIsBuffering(true); 
    stopAllAudio();

    // 保护计时器：如果 5.5 秒模型都没说话，强行解除调频动画
    if (bufferTimeoutRef.current) clearTimeout(bufferTimeoutRef.current);
    bufferTimeoutRef.current = window.setTimeout(() => {
        setIsBuffering(false);
    }, 5500);
    
    setTranscriptions(prev => [...prev, { role: 'user', text: `[Tuning into ${material.title} channel...]` }]);
    
    if (activeSessionRef.current) {
        // 显式发送点播文本
        activeSessionRef.current.send({
            parts: [{ text: material.prompt }]
        });
    }
  };

  const handleAddVocabularyEntry = (entry: DictionaryEntry) => {
    setVocabulary(prev => [...prev, entry]);
  };

  const isImmersive = activeMode === PracticeMode.IMMERSIVE;

  return (
    <div className="flex flex-col gap-6 animate-fadeIn w-full max-w-6xl mx-auto px-4 pb-12">
      {status !== SessionStatus.ACTIVE ? (
        <div className="max-w-2xl mx-auto w-full space-y-8 mt-10">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-black text-[#2d3a2d]">选择你的训练场</h2>
            <p className="text-[#4a7c59] text-sm font-bold">Carl 已经准备好为你提供纯正的语音环境</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {(Object.entries(MODE_CONFIGS) as [PracticeMode, any][]).map(([mode, config]) => (
              <button 
                key={mode} 
                onClick={() => setActiveMode(mode as PracticeMode)} 
                className={`p-6 rounded-[32px] border-2 transition-all text-left group flex flex-col items-center text-center ${activeMode === mode ? 'bg-white border-[#4a7c59] shadow-xl scale-105' : 'bg-white/50 border-transparent hover:bg-white/80'}`}
              >
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 transition-all shadow-sm ${activeMode === mode ? (config.theme + ' text-white scale-110') : 'bg-[#f1f7f1] text-[#4a7c59]'}`}>
                  <i className={`fas ${config.icon} text-xl`}></i>
                </div>
                <div className="text-sm font-black text-[#2d3a2d]">{config.label}</div>
              </button>
            ))}
          </div>
          <button 
            onClick={startSession} 
            disabled={status === SessionStatus.CONNECTING} 
            className={`w-full py-6 text-white rounded-[32px] font-black shadow-2xl hover:shadow-[#4a7c59]/40 transition-all text-xl flex items-center justify-center gap-4 ${activeMode === PracticeMode.IMMERSIVE ? 'bg-indigo-600' : 'bg-[#4a7c59]'}`}
          >
            {status === SessionStatus.CONNECTING ? <i className="fas fa-circle-notch fa-spin"></i> : <i className="fas fa-phone-alt"></i>}
            {status === SessionStatus.CONNECTING ? '正在建立加密隧道...' : (isImmersive ? '开启沉浸式电台' : '开始对话')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[85vh] relative">
          <div className={`lg:col-span-8 flex flex-col glass-panel rounded-[48px] p-6 shadow-2xl relative overflow-hidden transition-all duration-700 ${isImmersive ? 'border-indigo-200' : 'border-emerald-100'}`}>
            <div className="flex justify-between items-center mb-6 z-10 px-4">
              <span className={`px-4 py-1.5 rounded-full text-[11px] font-black uppercase inline-flex items-center gap-2 ${isImmersive ? 'bg-indigo-600 text-white' : 'bg-[#4a7c59] text-white'}`}>
                {isImmersive && <i className="fas fa-satellite-dish animate-pulse"></i>}
                {MODE_CONFIGS[activeMode].label}
              </span>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setShowMobileDict(!showMobileDict)}
                  className="lg:hidden w-8 h-8 flex items-center justify-center bg-white border border-[#e2eee2] rounded-full text-[#4a7c59] relative"
                >
                  <i className="fas fa-book"></i>
                  {vocabulary.length > 0 && <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full border-2 border-white"></span>}
                </button>
                <div className="flex items-center gap-2 px-4 py-1.5 bg-white/80 rounded-full border border-emerald-50">
                  <span className={`w-2 h-2 rounded-full animate-pulse ${isImmersive ? 'bg-indigo-500' : 'bg-emerald-500'}`}></span>
                  <span className="text-[11px] font-black uppercase text-[#4a7c59]">Live Session</span>
                </div>
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto custom-scrollbar space-y-6 px-4 pb-32 pt-2">
              {isImmersive && (
                <div className="mb-10 animate-fadeIn">
                  <div className="flex items-center justify-between mb-4 px-2">
                    <div className="flex items-center gap-2">
                        <i className="fas fa-play-circle text-indigo-500 text-sm"></i>
                        <h3 className="text-[11px] font-black text-indigo-600 uppercase tracking-widest">听力点播台</h3>
                    </div>
                    {isBuffering && (
                        <div className="flex items-center gap-2 text-[10px] font-black text-indigo-500 animate-pulse">
                            <i className="fas fa-broadcast-tower"></i> 正在调频中...
                        </div>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                    {LISTENING_MATERIALS.map(m => (
                      <button
                        key={m.id}
                        onClick={() => handlePlayMaterial(m)}
                        className={`flex items-center gap-4 p-4 rounded-2xl border transition-all text-left group ${activeMaterial === m.id ? 'bg-indigo-50 border-indigo-200 shadow-inner' : 'bg-white border-indigo-50 hover:border-indigo-100 hover:shadow-sm'}`}
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg transition-all ${activeMaterial === m.id ? 'bg-indigo-600 text-white animate-bounce' : 'bg-indigo-50 text-indigo-500 group-hover:scale-110'}`}>
                          <i className={`fas ${m.icon}`}></i>
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-black text-[#2d3a2d]">{m.title}</div>
                          <div className="text-[10px] text-indigo-600/60 font-medium">{m.desc}</div>
                        </div>
                        {activeMaterial === m.id && !isBuffering && (
                          <div className="flex gap-0.5">
                             <div className="w-1 h-3 bg-indigo-500 animate-[bounce_0.6s_ease-in-out_infinite]"></div>
                             <div className="w-1 h-3 bg-indigo-500 animate-[bounce_0.6s_ease-in-out_0.2s_infinite]"></div>
                             <div className="w-1 h-3 bg-indigo-500 animate-[bounce_0.6s_ease-in-out_0.4s_infinite]"></div>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {transcriptions.length === 0 && !partialInput && !partialOutput && (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-20">
                  <div className={`w-20 h-20 rounded-full flex items-center justify-center text-white ${isImmersive ? 'bg-indigo-600' : 'bg-[#4a7c59]'}`}>
                    <i className="fas fa-microphone-lines text-3xl"></i>
                  </div>
                  <p className="font-black text-sm uppercase tracking-widest">Carl 正在听你说话</p>
                </div>
              )}

              {transcriptions.map((t, i) => (
                <div key={i} className={`flex flex-col ${t.role === 'user' ? 'items-end' : 'items-start'} animate-fadeIn`}>
                  <div className={`max-w-[90%] px-5 py-3.5 rounded-3xl text-[15px] font-medium leading-relaxed shadow-sm ${t.role === 'user' ? (isImmersive ? 'bg-indigo-600 text-white shadow-indigo-200' : 'bg-[#4a7c59] text-white shadow-[#4a7c59]/20') + ' rounded-tr-none' : 'bg-white border border-[#e2eee2] text-[#2d3a2d] rounded-tl-none'}`}>
                    {t.text}
                  </div>
                </div>
              ))}

              {corrections.map(c => (
                <div key={c.id} className="mx-4 p-5 bg-amber-50/80 border-l-[6px] border-amber-400 rounded-2xl shadow-sm animate-fadeIn space-y-2">
                  <div className="flex items-center gap-2 text-[10px] font-black text-amber-700 uppercase tracking-tighter">
                    <i className="fas fa-magic"></i> 语法实时修正
                  </div>
                  <div className="font-extrabold text-[#2d3a2d] text-base">{c.corrected}</div>
                  <div className="text-[11px] text-[#4a7c59] font-medium opacity-80">{c.explanation}</div>
                </div>
              ))}

              {partialInput && (
                <div className="flex justify-end pr-2 animate-pulse">
                  <div className="text-right text-[13px] text-[#4a7c59] font-bold opacity-50 bg-[#f1f7f1] px-4 py-2 rounded-2xl border border-[#e2eee2]">
                    {partialInput}...
                  </div>
                </div>
              )}
              
              {partialOutput && (
                <div className="flex justify-start pl-2">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className={`w-1.5 h-1.5 rounded-full animate-bounce ${isImmersive ? 'bg-indigo-500' : 'bg-emerald-500'}`}></div>
                      <div className={`w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:0.2s] ${isImmersive ? 'bg-indigo-500' : 'bg-emerald-500'}`}></div>
                      <div className={`w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:0.4s] ${isImmersive ? 'bg-indigo-500' : 'bg-emerald-500'}`}></div>
                    </div>
                    <span className="text-[11px] font-black text-[#4a7c59]/40 uppercase tracking-widest">Carl is responding</span>
                  </div>
                </div>
              )}
            </div>

            <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-white via-white/95 to-transparent pt-16">
              <div className="flex flex-col items-center gap-6">
                <div className="flex items-end justify-center gap-1.5 h-16 w-full max-w-sm">
                  {visualizerData.map((v, i) => (
                    <div 
                      key={i} 
                      className={`w-2 rounded-full transition-all duration-75 shadow-sm ${isAISpeakingRef.current ? (isImmersive ? 'bg-indigo-400' : 'bg-amber-400 animate-pulse') : (isImmersive ? 'bg-indigo-200' : 'bg-[#4a7c59]')}`} 
                      style={{ height: `${Math.max(12, v * 3)}%` }}
                    ></div>
                  ))}
                </div>
                <div className="w-full flex gap-4 max-w-md">
                  <button 
                    onClick={() => setIsMuted(!isMuted)} 
                    className={`flex-1 py-5 rounded-[24px] font-black shadow-lg transition-all active:scale-95 flex items-center justify-center gap-3 ${isMuted ? 'bg-amber-100 text-amber-600 border border-amber-200' : 'bg-[#f1f7f1] text-[#4a7c59] border border-[#e2eee2]'}`}
                  >
                    <i className={`fas ${isMuted ? 'fa-microphone-slash' : 'fa-microphone'} text-lg`}></i>
                    {isMuted ? '恢复交流' : '静音模式'}
                  </button>
                  <button 
                    onClick={() => activeSessionRef.current?.close()} 
                    className="px-10 py-5 bg-rose-500 text-white rounded-[24px] font-black shadow-xl hover:bg-rose-600 active:scale-95 transition-all flex items-center justify-center"
                  >
                    <i className="fas fa-phone-slash text-xl"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className={`lg:col-span-4 h-full ${showMobileDict ? 'fixed inset-0 z-[60] bg-white lg:relative lg:bg-transparent flex flex-col p-6' : 'hidden lg:block'}`}>
             {showMobileDict && (
                <button 
                  onClick={() => setShowMobileDict(false)}
                  className="lg:hidden mb-4 w-10 h-10 flex items-center justify-center bg-[#f1f7f1] rounded-full text-[#4a7c59] font-black"
                >
                  <i className="fas fa-chevron-left"></i>
                </button>
             )}
            <Dictionary entries={vocabulary} onAddEntry={handleAddVocabularyEntry} />
          </div>
        </div>
      )}
    </div>
  );
};

export default TutorInterface;
