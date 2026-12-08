import { supabase } from './supabase';

export type StoredMission = { id: number; title: string; emoji: string; points: number; done: boolean };
export type StoredMood = { mood: string; emoji: string; created_at: string };
export type StoredMessage = { role: string; content: string; created_at: string };
export type LucaStore = { moods: StoredMood[]; messages: StoredMessage[]; missions: StoredMission[]; score: number; screenMinutes: number; crisis: null };


export async function addMood(mood: string, emoji: string) {
  if (supabase) {
    try {
      const { error } = await supabase.from('moods').insert({ mood, emoji });
      if (!error) return;
    } catch (e) {
      console.warn("Supabase addMood failed, falling back to localStorage:", e);
    }
  }

  if (typeof window !== 'undefined') {
    const newMood = { mood, emoji, created_at: new Date().toISOString() };
    const moods = JSON.parse(localStorage.getItem('luca_moods') || '[]');
    moods.unshift(newMood);
    localStorage.setItem('luca_moods', JSON.stringify(moods.slice(0, 50)));
  }
}

export async function addMessage(role: string, content: string, crisisLevel?: string | null) {
  if (supabase) {
    try {
      const { error } = await supabase.from('messages').insert({ role, content });
      if (!error) {
        if (crisisLevel === 'HIGH' || crisisLevel === 'MEDIUM') {
          await supabase.from('alerts').insert({
            level: crisisLevel,
            message: `Crisis level ${crisisLevel} detected`,
            child_message: content,
            resolved: false,
          });
        }
        return;
      }
    } catch (e) {
      console.warn("Supabase addMessage failed, falling back to localStorage:", e);
    }
  }

  if (typeof window !== 'undefined') {
    const newMsg = { role, content, created_at: new Date().toISOString() };
    const messages = JSON.parse(localStorage.getItem('luca_messages') || '[]');
    messages.push(newMsg);
    localStorage.setItem('luca_messages', JSON.stringify(messages.slice(-100)));

    if (crisisLevel === 'HIGH' || crisisLevel === 'MEDIUM') {
      const newAlert = {
        id: Math.random().toString(36).substring(2, 9),
        level: crisisLevel,
        message: `Crisis level ${crisisLevel} detected`,
        child_message: content,
        resolved: false,
        created_at: new Date().toISOString(),
      };
      const alerts = JSON.parse(localStorage.getItem('luca_alerts') || '[]');
      alerts.unshift(newAlert);
      localStorage.setItem('luca_alerts', JSON.stringify(alerts));
    }
  }
}

export async function updateMissions(missions: StoredMission[]) {
  if (supabase) {
    try {
      let hasError = false;
      for (const mission of missions) {
        const { error } = await supabase.from('missions').upsert({
          id: mission.id,
          title: mission.title,
          emoji: mission.emoji,
          points: mission.points,
          done: mission.done,
        });
        if (error) hasError = true;
      }
      if (!hasError) return;
    } catch (e) {
      console.warn("Supabase updateMissions failed, falling back to localStorage:", e);
    }
  }

  if (typeof window !== 'undefined') {
    localStorage.setItem('luca_missions', JSON.stringify(missions));
  }
}

export async function updateScore(value: number) {
  if (supabase) {
    try {
      const { error } = await supabase.from('score').upsert({ id: 1, value });
      if (!error) return;
    } catch (e) {
      console.warn("Supabase updateScore failed, falling back to localStorage:", e);
    }
  }

  if (typeof window !== 'undefined') {
    localStorage.setItem('luca_score', String(value));
  }
}

export async function getStore(): Promise<LucaStore> {
  if (supabase) {
    try {
      const [moods, messages, missions, score] = await Promise.all([
        supabase.from('moods').select('*').order('created_at', { ascending: false }).limit(7),
        supabase.from('messages').select('*').order('created_at', { ascending: true }).limit(50),
        supabase.from('missions').select('*').order('id'),
        supabase.from('score').select('*').single(),
      ]);

      if (!moods.error && !messages.error && !missions.error) {
        return {
          moods: moods.data || [],
          messages: messages.data || [],
          missions: missions.data || [],
          score: score.data?.value || 120,
          screenMinutes: 12,
          crisis: null,
        };
      }
    } catch (e) {
      console.warn("Supabase getStore failed, falling back to localStorage:", e);
    }
  }

  // localStorage Fallback
  if (typeof window !== 'undefined') {
    const moods = JSON.parse(localStorage.getItem('luca_moods') || '[]');
    const messages = JSON.parse(localStorage.getItem('luca_messages') || '[]');
    const storedMissions = JSON.parse(localStorage.getItem('luca_missions') || '[]');
    const scoreVal = localStorage.getItem('luca_score');
    const score = scoreVal ? Number(scoreVal) : 120;

    // Use default missions if none are saved yet
    const missions = storedMissions.length > 0 ? storedMissions : [
      { id: 1, title: 'Go outside & find 3 cool things', emoji: '🌳', points: 20, done: false },
      { id: 2, title: 'Help someone at home today', emoji: '🤝', points: 15, done: false },
      { id: 3, title: 'Do 20 jumping jacks', emoji: '⚡', points: 10, done: false },
      { id: 4, title: 'Call or talk to a friend IRL', emoji: '📞', points: 15, done: false },
      { id: 5, title: 'Draw something you saw today', emoji: '🎨', points: 10, done: false },
      { id: 6, title: 'Play outside for 15 mins', emoji: '🏃', points: 25, done: false },
      { id: 7, title: 'Cook or help make something', emoji: '🍳', points: 15, done: false },
    ];

    return {
      moods,
      messages,
      missions,
      score,
      screenMinutes: 12,
      crisis: null,
    };
  }

  return {
    moods: [],
    messages: [],
    missions: [],
    score: 120,
    screenMinutes: 12,
    crisis: null,
  };
}

export async function resolveCrisis() {
  if (supabase) {
    try {
      const { error } = await supabase.from('alerts').update({ resolved: true }).eq('resolved', false);
      if (!error) return;
    } catch (e) {
      console.warn("Supabase resolveCrisis failed, falling back to localStorage:", e);
    }
  }

  if (typeof window !== 'undefined') {
    const alerts = JSON.parse(localStorage.getItem('luca_alerts') || '[]');
    const updated = alerts.map((a: Record<string, unknown>) => ({ ...a, resolved: true }));
    localStorage.setItem('luca_alerts', JSON.stringify(updated));
  }
}