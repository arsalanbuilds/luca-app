import { supabase } from './supabase';

export type AlertLevel = 'SOS' | 'BULLYING' | 'DEPRESSION' | 'HARASSMENT' | 'SELF_HARM' | 'LONELINESS' | 'HIGH' | 'MEDIUM';

export interface SOSAlert {
  id?: string;
  level: AlertLevel;
  message: string;
  child_message: string;
  resolved: boolean;
  created_at?: string;
}

export const CRISIS_KEYWORDS: Record<Exclude<AlertLevel, 'HIGH' | 'MEDIUM'>, string[]> = {
  SOS: ['want to die', 'kill myself', 'end my life', 'suicide', 'hurt myself', 'not worth living', 'want to disappear', 'wish i was dead'],
  SELF_HARM: ['cut myself', 'hurt myself', 'self harm', 'burn myself', 'hitting myself', 'harming myself'],
  DEPRESSION: ['worthless', 'useless', 'nobody cares', 'hate myself', 'hopeless', 'empty inside', 'nothing matters', 'give up', 'feel empty', 'always sad', 'cant stop crying', 'feel broken'],
  BULLYING: ['being bullied', 'they hit me', 'bully', 'beat me up', 'pushed me', 'humiliated', 'they make fun', 'everyone hates me', 'bullying me', 'getting bullied', 'bullied at school', 'making fun of me', 'calling me names', 'they tease me', 'teasing me', 'mean to me', 'bullied'],
  HARASSMENT: ['touched me', 'made me uncomfortable', 'harassed', 'inappropriate', 'scared of them', 'someone touched', 'feeling unsafe', 'feel unsafe'],
  LONELINESS: ['no friends', 'nobody likes me', 'always alone', 'no one talks to me', 'invisible', 'feel alone', 'i am alone', 'so lonely', 'no one cares', 'eat alone', 'sit alone', 'nobody wants me', 'feel left out'],
};

export const ALERT_CONFIG: Record<AlertLevel, { emoji: string; color: string; label: string; priority: number }> = {
  SOS: { emoji: '🆘', color: 'red', label: 'SOS — Immediate attention needed', priority: 1 },
  SELF_HARM: { emoji: '🚨', color: 'red', label: 'Self-harm concern detected', priority: 2 },
  DEPRESSION: { emoji: '💙', color: 'orange', label: 'Signs of depression detected', priority: 3 },
  BULLYING: { emoji: '⚠️', color: 'orange', label: 'Bullying reported', priority: 4 },
  HARASSMENT: { emoji: '🛡️', color: 'orange', label: 'Harassment concern reported', priority: 5 },
  LONELINESS: { emoji: '💜', color: 'yellow', label: 'Loneliness & isolation detected', priority: 6 },
  HIGH: { emoji: '🆘', color: 'red', label: 'High Distress Alert', priority: 1 },
  MEDIUM: { emoji: '💙', color: 'orange', label: 'Medium Distress Concern', priority: 3 },
};

export function detectCrisis(message: string): AlertLevel | null {
  const lower = message.toLowerCase();
  for (const level of ['SOS', 'SELF_HARM', 'DEPRESSION', 'BULLYING', 'HARASSMENT', 'LONELINESS'] as AlertLevel[]) {
    if (CRISIS_KEYWORDS[level as Exclude<AlertLevel, 'HIGH' | 'MEDIUM'>]?.some(keyword => lower.includes(keyword))) {
      return level;
    }
  }
  return null;
}

export async function saveAlert(alert: Omit<SOSAlert, 'id' | 'created_at'>) {
  if (supabase) {
    try {
      const { error } = await supabase.from('alerts').insert({
        level: alert.level,
        message: alert.message,
        child_message: alert.child_message,
        resolved: false,
      });
      if (!error) return;
    } catch (e) {
      console.warn("Supabase saveAlert failed, falling back to localStorage:", e);
    }
  }

  if (typeof window !== 'undefined') {
    const newAlert = {
      id: Math.random().toString(36).substring(2, 9),
      level: alert.level,
      message: alert.message,
      child_message: alert.child_message,
      resolved: false,
      created_at: new Date().toISOString(),
    };
    const alerts = JSON.parse(localStorage.getItem('luca_alerts') || '[]');
    alerts.unshift(newAlert);
    localStorage.setItem('luca_alerts', JSON.stringify(alerts));
  }
}

export async function getAlerts(): Promise<SOSAlert[]> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('alerts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      if (!error) return data || [];
    } catch (e) {
      console.warn("Supabase getAlerts failed, falling back to localStorage:", e);
    }
  }

  if (typeof window !== 'undefined') {
    const alerts = JSON.parse(localStorage.getItem('luca_alerts') || '[]');
    return alerts.slice(0, 20);
  }

  return [];
}

export async function resolveAlert(id: string) {
  if (supabase) {
    try {
      const { error } = await supabase.from('alerts').update({ resolved: true }).eq('id', id);
      if (!error) return;
    } catch (e) {
      console.warn("Supabase resolveAlert failed, falling back to localStorage:", e);
    }
  }

  if (typeof window !== 'undefined') {
    const alerts = JSON.parse(localStorage.getItem('luca_alerts') || '[]');
    const updated = alerts.map((a: SOSAlert) => a.id === id ? { ...a, resolved: true } : a);
    localStorage.setItem('luca_alerts', JSON.stringify(updated));
  }
}

export function requestNotificationPermission() {
  if (typeof window === 'undefined') return;
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

export function sendParentNotification(alert: SOSAlert) {
  if (typeof window === 'undefined') return;
  const config = ALERT_CONFIG[alert.level];
  if (!config) return;
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(`${config.emoji} Luca Alert — ${config.label}`, {
      body: `Your child said: "${alert.child_message?.slice(0, 80)}..." — Please check the Luca dashboard now.`,
      icon: '/favicon.ico',
    });
  }
}