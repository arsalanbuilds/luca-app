export interface MoodEntry {
  mood: string;
  emoji: string;
  timestamp: string;
}

export interface MessageEntry {
  role: string;
  content: string;
  timestamp: string;
}

export interface MissionEntry {
  id: number;
  title: string;
  emoji: string;
  points: number;
  done: boolean;
}

export interface CrisisEntry {
  level: string;
  timestamp: string;
  resolved: boolean;
}

export interface LucaStore {
  moods: MoodEntry[];
  messages: MessageEntry[];
  missions: MissionEntry[];
  crisis: CrisisEntry | null;
  score: number;
  screenMinutes: number;
  lastUpdated: string;
}

const DEFAULT_STORE: LucaStore = {
  moods: [],
  messages: [],
  missions: [],
  crisis: null,
  score: 120,
  screenMinutes: 0,
  lastUpdated: new Date().toISOString(),
};

export function getStore(): LucaStore {
  if (typeof window === 'undefined') return DEFAULT_STORE;
  try {
    const raw = localStorage.getItem('luca_store');
    return raw ? JSON.parse(raw) : DEFAULT_STORE;
  } catch {
    return DEFAULT_STORE;
  }
}

export function saveStore(data: Partial<LucaStore>) {
  if (typeof window === 'undefined') return;
  const current = getStore();
  const updated = { ...current, ...data, lastUpdated: new Date().toISOString() };
  localStorage.setItem('luca_store', JSON.stringify(updated));
}

export function addMood(mood: string, emoji: string) {
  const current = getStore();
  const newMood: MoodEntry = { mood, emoji, timestamp: new Date().toISOString() };
  const moods = [newMood, ...current.moods].slice(0, 7);
  saveStore({ moods });
}

export function addMessage(role: string, content: string, crisisLevel?: string | null) {
  const current = getStore();
  const newMsg: MessageEntry = { role, content, timestamp: new Date().toISOString() };
  const messages = [...current.messages, newMsg].slice(-50);
  
  let crisis = current.crisis;
  if (crisisLevel === 'HIGH' || crisisLevel === 'MEDIUM') {
    crisis = { level: crisisLevel, timestamp: new Date().toISOString(), resolved: false };
  }
  saveStore({ messages, crisis });
}

export function updateMissions(missions: MissionEntry[]) {
  saveStore({ missions });
}

export function updateScore(score: number) {
  saveStore({ score });
}

export function resolveCrisis() {
  const current = getStore();
  if (current.crisis) {
    saveStore({ crisis: { ...current.crisis, resolved: true } });
  }
}

export function addScreenMinutes(mins: number) {
  const current = getStore();
  saveStore({ screenMinutes: current.screenMinutes + mins });
}