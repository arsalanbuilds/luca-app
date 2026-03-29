import { supabase } from './supabase';

export async function addMood(mood: string, emoji: string) {
  await supabase.from('moods').insert({ mood, emoji });
}

export async function addMessage(role: string, content: string, crisisLevel?: string | null) {
  await supabase.from('messages').insert({ role, content });
  if (crisisLevel === 'HIGH' || crisisLevel === 'MEDIUM') {
    await supabase.from('alerts').insert({
      level: crisisLevel,
      message: `Crisis level ${crisisLevel} detected`,
      child_message: content,
      resolved: false,
    });
  }
}

export async function updateMissions(missions: any[]) {
  for (const mission of missions) {
    await supabase.from('missions').upsert({
      id: mission.id,
      title: mission.title,
      emoji: mission.emoji,
      points: mission.points,
      done: mission.done,
    });
  }
}

export async function updateScore(value: number) {
  await supabase.from('score').upsert({ id: 1, value });
}

export async function getStore() {
  const [moods, messages, missions, score] = await Promise.all([
    supabase.from('moods').select('*').order('created_at', { ascending: false }).limit(7),
    supabase.from('messages').select('*').order('created_at', { ascending: true }).limit(50),
    supabase.from('missions').select('*').order('id'),
    supabase.from('score').select('*').single(),
  ]);
  return {
    moods: moods.data || [],
    messages: messages.data || [],
    missions: missions.data || [],
    score: score.data?.value || 120,
    screenMinutes: 12,
    crisis: null,
  };
}

export async function resolveCrisis() {
  await supabase.from('alerts').update({ resolved: true }).eq('resolved', false);
}