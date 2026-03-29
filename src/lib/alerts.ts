export type AlertLevel = 'SOS' | 'BULLYING' | 'DEPRESSION' | 'HARASSMENT' | 'SELF_HARM' | 'LONELINESS';

export interface SOSAlert {
  level: AlertLevel;
  message: string;
  childMessage: string;
  timestamp: string;
  resolved: boolean;
}

export const CRISIS_KEYWORDS: Record<AlertLevel, string[]> = {
  SOS: [
    'want to die', 'kill myself', 'end my life', 'suicide', 'hurt myself',
    'not worth living', 'want to disappear', 'wish i was dead', 'end it all',
    'no reason to live', 'better off without me',
  ],
  SELF_HARM: [
    'cut myself', 'hurt myself', 'self harm', 'burn myself', 'hitting myself',
    'harming myself', 'injuring myself', 'scratching myself',
  ],
  DEPRESSION: [
    'worthless', 'useless', 'nobody cares', 'hate myself', 'hopeless',
    'empty inside', 'nothing matters', 'give up', 'feel empty', 'feel like nothing',
    'no point', 'what is the point', 'tired of everything', 'exhausted of life',
    'feel invisible', 'feel dead inside', 'feel numb', 'always sad',
    'cant stop crying', 'cry myself', 'feel broken',
  ],
  BULLYING: [
    'being bullied', 'they hit me', 'bully', 'beat me up', 'pushed me',
    'humiliated', 'they make fun', 'everyone hates me', 'kids bully',
    'people bully', 'someone bullied', 'bullying me', 'getting bullied',
    'bullied at school', 'bullied me', 'making fun of me', 'laughing at me',
    'calling me names', 'they tease me', 'teasing me', 'mean to me',
    'excluding me', 'left out', 'they ignore me', 'spreading rumors',
    'said bad things about me', 'threatened me', 'someone threatened',
  ],
  HARASSMENT: [
    'touched me', 'made me uncomfortable', 'harassed', 'inappropriate',
    'scared of them', 'someone touched', 'touched me wrongly',
    'someone is following', 'feeling unsafe', 'feel unsafe', 'someone scares me',
    'someone scary', 'makes me scared',
  ],
  LONELINESS: [
    'no friends', 'nobody likes me', 'always alone', 'no one talks to me',
    'invisible', 'feel alone', 'i am alone', 'so lonely', 'no one cares',
    'eat alone', 'sit alone', 'play alone', 'no one to talk',
    'nobody talks to me', 'nobody wants me', 'nobody includes me',
    'feel left out', 'no one invites me', 'no one plays with me',
  ],
};

export const ALERT_CONFIG: Record<AlertLevel, { emoji: string; color: string; label: string; priority: number }> = {
  SOS: { emoji: '🆘', color: 'red', label: 'SOS — Immediate attention needed', priority: 1 },
  SELF_HARM: { emoji: '🚨', color: 'red', label: 'Self-harm concern detected', priority: 2 },
  DEPRESSION: { emoji: '💙', color: 'orange', label: 'Signs of depression detected', priority: 3 },
  BULLYING: { emoji: '⚠️', color: 'orange', label: 'Bullying reported', priority: 4 },
  HARASSMENT: { emoji: '🛡️', color: 'orange', label: 'Harassment concern reported', priority: 5 },
  LONELINESS: { emoji: '💜', color: 'yellow', label: 'Loneliness & isolation detected', priority: 6 },
};

export function detectCrisis(message: string): AlertLevel | null {
  const lower = message.toLowerCase();
  for (const level of ['SOS', 'SELF_HARM', 'DEPRESSION', 'BULLYING', 'HARASSMENT', 'LONELINESS'] as AlertLevel[]) {
    if (CRISIS_KEYWORDS[level].some(keyword => lower.includes(keyword))) {
      return level;
    }
  }
  return null;
}

export function saveAlert(alert: SOSAlert) {
  if (typeof window === 'undefined') return;
  const existing = getAlerts();
  const updated = [alert, ...existing].slice(0, 20);
  localStorage.setItem('luca_alerts', JSON.stringify(updated));
}

export function getAlerts(): SOSAlert[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem('luca_alerts');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function resolveAlert(timestamp: string) {
  const alerts = getAlerts();
  const updated = alerts.map(a =>
    a.timestamp === timestamp ? { ...a, resolved: true } : a
  );
  localStorage.setItem('luca_alerts', JSON.stringify(updated));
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
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(`${config.emoji} Luca Alert — ${config.label}`, {
      body: `Your child said: "${alert.childMessage.slice(0, 80)}..." — Please check the Luca dashboard now.`,
      icon: '/favicon.ico',
    });
  }
}