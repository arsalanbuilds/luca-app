'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Home, Leaf, Users } from 'lucide-react';
import { getStore, type LucaStore } from '@/lib/store';
import { getAlerts, resolveAlert, SOSAlert, ALERT_CONFIG } from '@/lib/alerts';

const MOOD_EMOJI: Record<string, string> = {
  great: '🤩', happy: '😊', ok: '😐', sad: '😢', angry: '😤',
};

export default function ParentDashboard() {
  const [tab, setTab] = useState<'overview' | 'activity' | 'controls' | 'reports'>('overview');
  const [store, setStore] = useState<LucaStore | null>(null);
  const [alerts, setAlerts] = useState<SOSAlert[]>([]);

  useEffect(() => {
    const load = async () => {
      const storeData = await getStore();
      setStore(storeData);
      const alertData = await getAlerts();
      setAlerts(alertData);
    };
    load();
    const interval = setInterval(load, 3000);
    return () => clearInterval(interval);
  }, []);

  const moods = store?.moods || [];
  const messages = store?.messages || [];
  const missions = store?.missions || [];
  const score = store?.score || 0;
  const completedMissions = missions.filter((m) => m.done).length;
  const lastMood = moods[0];

  const validAlerts = alerts.filter(a => ALERT_CONFIG[a.level as keyof typeof ALERT_CONFIG]);
  const unresolvedAlerts = validAlerts.filter(a => !a.resolved);

  const todayMessages = messages.filter((m) => {
    const today = new Date().toDateString();
    return new Date(m.created_at).toDateString() === today;
  });

  return (
    <div className="app-frame parent-frame">
      <aside className="app-sidebar parent-sidebar" aria-label="Luca navigation">
        <Link className="sidebar-logo" href="/" aria-label="Luca home"><Leaf size={23}/></Link>
        <div className="sidebar-icons"><Link href="/" className="sidebar-icon" aria-label="Welcome"><Home size={20}/></Link><span className="sidebar-icon active" aria-label="Parent dashboard"><Users size={20}/></span></div>
      </aside>
      <div className="parent-shell min-h-screen">

      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center shadow">
            <span className="text-xl">🌱</span>
          </div>
          <div>
            <h1 className="font-bold text-gray-800 text-lg leading-none">Luca Dashboard</h1>
            <p className="text-gray-400 text-xs">A little window into their day</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {unresolvedAlerts.length > 0 && (
            <div className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full animate-pulse">
              {unresolvedAlerts.length} alert{unresolvedAlerts.length > 1 ? 's' : ''}
            </div>
          )}

          <Link href="/" className="text-green-700 text-xs font-medium underline underline-offset-2">Change view</Link>
        </div>
      </div>

      {/* SOS Alerts */}
      {unresolvedAlerts.map(alert => {
        const config = ALERT_CONFIG[alert.level as keyof typeof ALERT_CONFIG];
        if (!config) return null;
        return (
          <div
            key={alert.id || alert.created_at}
            className={`mx-4 mt-4 border-2 rounded-2xl p-4 ${
              config.color === 'red' ? 'bg-red-50 border-red-300' :
              config.color === 'orange' ? 'bg-orange-50 border-orange-300' :
              'bg-yellow-50 border-yellow-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <span className="text-3xl">{config.emoji}</span>
              <div className="flex-1">
                <p className={`font-bold text-sm ${
                  config.color === 'red' ? 'text-red-700' :
                  config.color === 'orange' ? 'text-orange-700' : 'text-yellow-700'
                }`}>{config.label}</p>
                <p className="text-gray-600 text-sm mt-1">Your child said:</p>
                <p className="text-gray-800 text-sm italic font-medium mt-0.5 bg-white/60 rounded-xl px-3 py-2">
                  &quot;{alert.child_message}&quot;
                </p>
                <p className="text-gray-400 text-xs mt-2">
                  {alert.created_at ? new Date(alert.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                </p>
                <button
                  onClick={async () => {
                    if (alert.id) await resolveAlert(alert.id);
                    setAlerts(await getAlerts());
                  }}
                  className="mt-3 bg-gray-800 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-gray-900 transition-all"
                >
                  ✅ I&#39;ve spoken to my child
                </button>
              </div>
            </div>
          </div>
        );
      })}

      {/* Nav */}
      <div className="flex mx-4 mt-4 bg-white rounded-2xl p-1 shadow-sm border border-gray-100">
        {[
          { key: 'overview', label: '📊 Overview' },
          { key: 'activity', label: '📋 Activity' },
          { key: 'controls', label: '🔒 Controls' },
          { key: 'reports', label: '📝 Reports' },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            aria-pressed={tab === t.key}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              tab === t.key ? 'bg-purple-600 text-white shadow' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-4 space-y-4">

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3 text-center">
                <p className="text-2xl font-bold text-blue-600">—</p>
                <p className="text-xs font-bold text-gray-700 mt-1">Screen time</p>
                <p className="text-xs text-gray-400">coming soon</p>
              </div>
              <div className="bg-purple-50 border border-purple-100 rounded-2xl p-3 text-center">
                <p className="text-2xl font-bold text-purple-600">{completedMissions}/{missions.length || 7}</p>
                <p className="text-xs font-bold text-gray-700 mt-1">Missions</p>
                <p className="text-xs text-gray-400">completed</p>
              </div>
              <div className="bg-pink-50 border border-pink-100 rounded-2xl p-3 text-center">
                <p className="text-2xl">{lastMood ? MOOD_EMOJI[lastMood.mood] || '😊' : '—'}</p>
                <p className="text-xs font-bold text-gray-700 mt-1">Last mood</p>
                <p className="text-xs text-gray-400">
                  {lastMood ? new Date(lastMood.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'No data'}
                </p>
              </div>
            </div>

            {/* Mood history */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="font-bold text-gray-800 mb-3">😊 Mood check-ins</p>
              {moods.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-4">No mood check-ins yet — ask your child to open Luca!</p>
              ) : (
                <div className="flex gap-4 flex-wrap">
                  {moods.slice(0, 7).map((m, i) => (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <span className="text-2xl">{MOOD_EMOJI[m.mood] || '😊'}</span>
                      <span className="text-xs text-gray-400">
                        {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {moods.length > 0 && (
                <div className="mt-3 bg-purple-50 rounded-xl p-3">
                  <p className="text-purple-700 text-xs font-medium">🌱 Luca&#39;s insight</p>
                  <p className="text-gray-600 text-xs mt-1">
                    {lastMood?.mood === 'sad' || lastMood?.mood === 'angry'
                      ? "Your child seems to be having a tough time. A hug and some outdoor time could really help right now 🫶"
                      : "Your child is in a good place! Keep encouraging outdoor play and real-world activities 🌟"}
                  </p>
                </div>
              )}
            </div>

            {/* Score */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="font-bold text-gray-800 mb-3">⭐ Real World Score</p>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg">
                  <span className="text-white font-black text-xl">{score}</span>
                </div>
                <div className="flex-1">
                  <p className="text-gray-700 text-sm font-medium">Points from real-world activity</p>
                  <p className="text-gray-400 text-xs mt-1">{completedMissions} missions completed</p>
                  <div className="w-full bg-gray-100 rounded-full h-2 mt-2">
                    <div className="bg-gradient-to-r from-purple-500 to-indigo-500 h-2 rounded-full transition-all" style={{ width: `${Math.min((score / 300) * 100, 100)}%` }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Resolved alerts */}
            {validAlerts.filter(a => a.resolved).length > 0 && (
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <p className="font-bold text-gray-800 mb-3">✅ Resolved alerts</p>
                <div className="space-y-2">
                  {validAlerts.filter(a => a.resolved).map((alert, i) => {
                    const config = ALERT_CONFIG[alert.level as keyof typeof ALERT_CONFIG];
                    if (!config) return null;
                    return (
                      <div key={i} className="flex items-center gap-2 text-sm text-gray-500">
                        <span>{config.emoji}</span>
                        <span>{config.label}</span>
                        <span className="ml-auto text-xs">
                          {alert.created_at ? new Date(alert.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {/* ACTIVITY */}
        {tab === 'activity' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100">
              <p className="font-bold text-gray-800">📋 Today&#39;s conversation log</p>
              <p className="text-gray-400 text-xs mt-0.5">{todayMessages.length} messages today</p>
            </div>
            {todayMessages.length === 0 ? (
              <div className="p-8 text-center">
                <span className="text-4xl">💬</span>
                <p className="text-gray-400 text-sm mt-2">No conversations yet today</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50 max-h-96 overflow-y-auto">
                {todayMessages.map((msg, i) => (
                  <div key={i} className={`p-4 flex gap-3 ${msg.role === 'assistant' ? 'bg-purple-50/50' : ''}`}>
                    <span className="text-lg flex-shrink-0">{msg.role === 'assistant' ? '🌱' : '🧒'}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-400 mb-1">
                        {msg.role === 'assistant' ? 'Luca' : 'Your child'} · {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                      <p className="text-sm text-gray-700 break-words">{msg.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CONTROLS */}
        {tab === 'controls' && (
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <p className="text-xs font-bold uppercase tracking-widest text-green-700">A little more on the way</p>
            <h2 className="mt-2 text-xl font-bold text-gray-800">Parental controls</h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">Screen limits, reminders, content controls and parent notifications are planned. They are not active yet.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {['Screen time limits', 'Break reminders', 'Content controls', 'Parent notifications'].map(label => (
                <div key={label} className="rounded-xl bg-gray-50 p-4 text-sm font-medium text-gray-600">{label}<span className="ml-2 text-xs text-gray-500">Coming soon</span></div>
              ))}
            </div>
          </div>
        )}

        {/* REPORTS */}
        {tab === 'reports' && (
          <div className="space-y-3">
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-2xl">📝</span>
                <div>
                  <p className="font-bold text-gray-800">Weekly digest</p>
                  <p className="text-gray-400 text-xs">A snapshot of the activity shown here</p>
                </div>
              </div>
              <div className="space-y-3 text-sm text-gray-600">
                <div className="bg-purple-50 rounded-xl p-3">
                  <p className="font-semibold text-purple-700 mb-1">🧠 Learning</p>
                  <p>{messages.filter((m) => m.role === 'user').length > 0
                    ? `${messages.filter((m) => m.role === 'user').length} messages sent to Luca.`
                    : 'No learning sessions yet this week.'}</p>
                </div>
                <div className="bg-blue-50 rounded-xl p-3">
                  <p className="font-semibold text-blue-700 mb-1">💙 Emotional wellbeing</p>
                  <p>{moods.length > 0
                    ? `${moods.length} mood check-ins recorded. Last mood: ${lastMood?.mood || 'unknown'}.`
                    : 'No mood check-ins yet. Encourage your child to open Luca daily!'}</p>
                </div>
                <div className="bg-green-50 rounded-xl p-3">
                  <p className="font-semibold text-green-700 mb-1">🌍 Real world activity</p>
                  <p>{completedMissions > 0
                    ? `${completedMissions} real-world missions completed! Current score: ${score} points. Keep encouraging offline activities!`
                    : 'No missions completed yet. Check the missions tab with your child!'}</p>
                </div>
                <div className="bg-orange-50 rounded-xl p-3">
                  <p className="font-semibold text-orange-700 mb-1">⚠️ Safety & alerts</p>
                  <p>{validAlerts.length > 0
                    ? `${validAlerts.length} alert(s) shown. ${validAlerts.filter(a => a.resolved).length} marked resolved.`
                    : 'No alerts are shown here. Parent notifications are not available yet.'}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}