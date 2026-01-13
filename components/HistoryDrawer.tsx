
import React from 'react';
// Add PracticeMode and DifficultyLevel to the imported types
import { ChatSession, PracticeMode, DifficultyLevel } from '../types';
import { storage } from '../utils/storage';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  sessions: ChatSession[];
  onSelectSession: (session: ChatSession) => void;
  onDeleteSession?: (id: string) => void;
  currentSessionId?: string;
}

const HistoryDrawer: React.FC<HistoryDrawerProps> = ({ isOpen, onClose, sessions, onSelectSession, onDeleteSession, currentSessionId }) => {
  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return '今天';
    if (date.toDateString() === yesterday.toDateString()) return '昨天';
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('确定要删除这段对话记录吗？')) {
      onDeleteSession?.(id);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex">
      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative w-72 sm:w-80 bg-white h-full shadow-2xl flex flex-col animate-fadeIn">
        <div className="p-6 border-b border-[#f1f7f1] flex items-center justify-between">
          <h2 className="font-bold text-[#2d3a2d]">学习历程</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-[#f1f7f1] flex items-center justify-center text-[#4a7c59]">
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          {sessions.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-40">
              <i className="fas fa-calendar-alt text-4xl mb-4 text-[#4a7c59]"></i>
              <p className="text-xs font-bold">尚无对话记录<br/>开始你的第一次交流吧！</p>
            </div>
          ) : (
            <div className="space-y-6">
              {Array.from(new Set(sessions.map(s => formatDate(s.startTime)))).map(dateGroup => (
                <div key={dateGroup} className="space-y-2">
                  <h3 className="text-[10px] font-black text-[#4a7c59]/50 uppercase tracking-widest pl-2">
                    {dateGroup}
                  </h3>
                  {sessions.filter(s => formatDate(s.startTime) === dateGroup).map(session => (
                    <div key={session.id} className="group relative">
                      <button
                        onClick={() => { onSelectSession(session); onClose(); }}
                        className={`w-full text-left p-3 rounded-2xl transition-all border pr-10 ${
                          currentSessionId === session.id 
                          ? 'bg-[#4a7c59] text-white border-[#4a7c59] shadow-md' 
                          : 'bg-[#f1f7f1]/30 border-transparent hover:border-[#e2eee2] text-[#2d3a2d]'
                        }`}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <span className={`text-[10px] font-bold ${currentSessionId === session.id ? 'text-white/80' : 'text-[#4a7c59]'}`}>
                            {new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded ${currentSessionId === session.id ? 'bg-white/20' : 'bg-[#e2eee2]'}`}>
                            {session.messages.length} 轮
                          </span>
                        </div>
                        <p className={`text-xs font-semibold truncate ${currentSessionId === session.id ? 'text-white' : ''}`}>
                          {session.messages[0]?.text || '空会话'}
                        </p>
                      </button>
                      <button 
                        onClick={(e) => handleDelete(e, session.id)}
                        className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full hover:bg-rose-50 text-rose-400 opacity-0 group-hover:opacity-100 transition-all ${currentSessionId === session.id ? 'hover:bg-white/10 text-white/60' : ''}`}
                      >
                        <i className="fas fa-trash-alt text-[10px]"></i>
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[#f1f7f1]">
          <button 
            // PracticeMode and DifficultyLevel are now available due to added imports
            onClick={() => { onSelectSession({ id: Date.now().toString(), startTime: Date.now(), messages: [], corrections: [], mode: PracticeMode.EVERYDAY, difficulty: DifficultyLevel.INTERMEDIATE }); onClose(); }}
            className="w-full py-3 bg-[#4a7c59] text-white rounded-xl font-bold text-xs shadow-lg flex items-center justify-center gap-2"
          >
            <i className="fas fa-plus"></i> 开始新对话
          </button>
        </div>
      </div>
    </div>
  );
};

export default HistoryDrawer;
