export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  crisisLevel?: 'HIGH' | 'MEDIUM' | null;
}

export interface MoodEntry {
  id: string;
  childId: string;
  mood: 'happy' | 'great' | 'ok' | 'sad' | 'angry';
  timestamp: Date;
  note?: string;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  points: number;
  completed: boolean;
  category: 'physical' | 'social' | 'creative' | 'family';
  assignedDate: Date;
}

export interface ChildProfile {
  id: string;
  name: string;
  age: number;
  grade: number;
  interests: string[];
  parentId: string;
  realWorldScore: number;
  streak: number;
}

export interface CrisisAlert {
  id: string;
  childId: string;
  level: 'HIGH' | 'MEDIUM';
  timestamp: Date;
  context: string;
  resolved: boolean;
}

export interface ParentSettings {
  dailyLimitMinutes: number;
  breakReminderEnabled: boolean;
  contentFilterEnabled: boolean;
  homeworkHintOnly: boolean;
  weeklyDigestEnabled: boolean;
  crisisAlertsEnabled: boolean;
  bedtimeLockEnabled: boolean;
  bedtimeLockHour: number;
}

export interface ParentProfile {
  id: string;
  name: string;
  email: string;
  children: string[];
  settings: ParentSettings;
}