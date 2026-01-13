import { ChatSession } from '../types';

const STORAGE_KEY = 'carl_english_sessions';

// 深度剥离音频数据，防止序列化后的字符串撑爆 localStorage
const stripAudioData = (session: ChatSession): ChatSession => {
  return {
    ...session,
    messages: session.messages.map(m => ({
      ...m,
      audioData: undefined // 本地持久化时不保存音频原始字节，防止 5MB 限制导致的白屏崩溃
    }))
  };
};

export const storage = {
  getSessions: (): ChatSession[] => {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    try {
      return JSON.parse(data);
    } catch (e) {
      console.error('Storage Parse Err:', e);
      return [];
    }
  },
  saveSession: (session: ChatSession) => {
    try {
      const sessions = storage.getSessions();
      const cleanSession = stripAudioData(session);
      const index = sessions.findIndex(s => s.id === session.id);
      
      if (index >= 0) {
        sessions[index] = cleanSession;
      } else {
        sessions.unshift(cleanSession);
      }
      
      // 仅保留最近 20 条记录，确保空间充足
      const finalSessions = sessions.slice(0, 20).map(s => stripAudioData(s));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(finalSessions));
    } catch (e) {
      console.warn('Storage Full, cleaning up oldest:', e);
      localStorage.removeItem(STORAGE_KEY);
    }
  },
  deleteSession: (id: string) => {
    const sessions = storage.getSessions().filter(s => s.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  }
};