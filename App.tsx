
import React, { useState, useRef, useEffect } from 'react';
import Header from './components/Header';
import TutorInterface from './components/TutorInterface';
import HistoryDrawer from './components/HistoryDrawer';
import { ChatSession, Message, PracticeMode, DifficultyLevel } from './types';
import { storage } from './utils/storage';

const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSession, setCurrentSession] = useState<ChatSession>({
    id: Date.now().toString(),
    startTime: Date.now(),
    messages: [],
    corrections: [],
    mode: PracticeMode.EVERYDAY,
    difficulty: DifficultyLevel.INTERMEDIATE
  });
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  useEffect(() => {
    const loaded = storage.getSessions();
    setSessions(loaded);
  }, []);

  useEffect(() => {
    if (currentSession.messages.length > 0) {
      storage.saveSession(currentSession);
      setSessions(storage.getSessions());
    }
  }, [currentSession]);

  const handleUpdateMessages = (messages: Message[]) => {
    setCurrentSession(prev => ({ ...prev, messages }));
  };

  const handleSelectSession = (session: ChatSession) => {
    setCurrentSession(session);
    setIsHistoryOpen(false);
  };

  const handleDeleteSession = (id: string) => {
    storage.deleteSession(id);
    const updated = storage.getSessions();
    setSessions(updated);
    if (currentSession.id === id) {
      setCurrentSession({
        id: Date.now().toString(),
        startTime: Date.now(),
        messages: [],
        corrections: [],
        mode: PracticeMode.EVERYDAY,
        difficulty: DifficultyLevel.INTERMEDIATE
      });
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col selection:bg-[#d8e6d8] selection:text-[#2d3a2d] bg-[#f1f7f1]">
      <Header onOpenHistory={() => setIsHistoryOpen(true)} />
      
      <HistoryDrawer 
        isOpen={isHistoryOpen} 
        onClose={() => setIsHistoryOpen(false)} 
        sessions={sessions}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
        currentSessionId={currentSession.id}
      />

      <main className="flex-1 max-w-5xl mx-auto w-full px-0 sm:px-6 py-0 sm:py-10">
        <TutorInterface 
          currentSession={currentSession} 
          onUpdateMessages={handleUpdateMessages}
        />
        
        {currentSession.messages.length > 0 && (
          <div className="px-10 py-8 text-center animate-fadeIn">
            <p className="text-[10px] font-black text-[#4a7c59] uppercase tracking-[0.5em] opacity-30">
              对话已连接 | 正在进行自然语音学习
            </p>
          </div>
        )}
      </main>

      <footer className="py-8 text-center pb-safe opacity-20 hover:opacity-100 transition-opacity">
        <p className="text-[10px] font-black text-[#8fa38f] tracking-widest uppercase">
          &copy; 2025 CARL AI | 实时语音学习助手 (V1.5)
        </p>
      </footer>
    </div>
  );
};

export default App;
