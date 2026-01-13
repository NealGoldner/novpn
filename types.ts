
export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  translation?: string;
  timestamp: number;
}

export interface DictionaryEntry {
  word: string;
  phonetic: string;
  definition: string;
  chinese: string;
  example: string;
  timestamp: number;
}

export interface Correction {
  id: string;
  original: string;
  corrected: string;
  explanation: string;
  type: 'grammar' | 'pronunciation' | 'vocabulary';
  timestamp: number;
}

export interface ChatSession {
  id: string;
  startTime: number;
  mode: PracticeMode;
  difficulty: DifficultyLevel;
  messages: Message[];
  corrections: Correction[];
  vocabulary?: DictionaryEntry[];
}

export enum SessionStatus {
  IDLE = 'IDLE',
  CONNECTING = 'CONNECTING',
  ACTIVE = 'ACTIVE',
  ERROR = 'ERROR'
}

export enum PracticeMode {
  EVERYDAY = 'EVERYDAY',
  ROLEPLAY = 'ROLEPLAY',
  DEBATE = 'DEBATE',
  DIAGNOSIS = 'DIAGNOSIS',
  IMMERSIVE = 'IMMERSIVE'
}

export enum DifficultyLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED'
}
