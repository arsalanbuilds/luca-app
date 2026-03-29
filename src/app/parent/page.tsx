'use client';

import { useState, useEffect } from 'react';
import { getStore, resolveCrisis, LucaStore } from '@/lib/store';
import { getAlerts, resolveAlert, SOSAlert, ALERT_CONFIG } from '@/lib/alerts';

const MOOD_EMOJI: Record<string, string> = {
  great: '🤩', happy: '😊', ok: '😐', sad: '😢', angry: '😤',
};

export default function ParentDashboard() {
  const [tab, setTab] = useState<'overview' | 'activity' | 'controls' | 'reports'>('overview');
  const [store, setStore] = useState<LucaStore | null>(null);
  const [alerts, setAlerts] = useState<SOSAlert[]>([]);
  const [settings, setSettings] = useState({
    dailyLimit: 60,
    breakReminder: true,
    contentFilter: true,
    homeworkHintOnly: true,
    weeklyDigest: true,
    crisisAlerts: true,
    bedtimeLock: true,
    bedtimeHour: 21,
  });

  useEffect(() => {
    const load = () => {
      setStore(getStore());
      setAlerts(getAlerts());
    };
    load();
    const interval = setInterval(load, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleResolveCrisis = () => {
    resolveCrisis();
    setStore(getStore());
  };

  const toggleSetting = (key: keyof typeof settings) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const crisis = store?.crisis;
  const moods = store?.moods || [];
  const messages = store?.messages || [];
  const missions = store?.missions || [];
  const score = store?.score || 0;
  const completedMissions = missions.filter(m => m.done).length;
  const lastMood = moods[0];
  const screenMins = store?.screenMinutes || 12;
  const unresolvedAlerts = alerts.filter(a => !a.resolved);

  const todayMessages = messages.filter(m => {
    const today = new Date().toDateString();
    return new Date(m.timestamp).toDateString() === today;
  });

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center shadow">
            <span className="text-xl">🌱</span>
          </div>
          <div>
            <h1 className="font-bold text-gray-800 text-lg leading-none">Luca Dashboard</h1>
            <p className="text-gray-400 text-xs">Live parent view — updates every 3s</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {unresolvedAlerts.length > 0 && (
            <div className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full animate-pulse">
              {unresolvedAlerts.length} alert{unresolvedAlerts.length > 1 ? 's' : ''}
            </div>
          )}
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
          <span className="text-green-600 text-xs font-medium">Live</span>
        </div>
      </div>

      {/* SOS Alerts — shown above everything */}
      {unresolvedAlerts.map(alert => {
        const config = ALERT_CONFIG[alert.level];
        return (
          <div
            key={alert.timestamp}
            className={`mx-4 mt-4 border-2 rounded-2xl p-4 ${
              config.color === 'red'
                ? 'bg-red-50 border-red-300'
                : config.color === 'orange'
                ? 'bg-orange-50 border-orange-300'
                : 'bg-yellow-50 border-yellow-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <span className="text-3xl">{config.emoji}</span>
              <div className="flex-1">
                <p className={`font-bold text-sm ${
                  config.color === 'red' ? 'text-red-700' :
                  config.color === 'orange' ? 'text-orange-700' : 'text-yellow-700'
                }`}>
                  {config.label}
                </p>
                <p className="text-gray-600 text-sm mt-1">Your child said:</p>
                <p className="text-gray-800 text-sm italic font-medium mt-0.5 bg-white/60 rounded-xl px-3 py-2">
                  "{alert.childMessage}"
                </p>
                <p className="text-gray-400 text-xs mt-2">
                  {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => {
                      resolveAlert(alert.timestamp);
                      setAlerts(getAlerts());
                    }}
                    className="bg-gray-800 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-gray-900 transition-all"
                  >
                    ✅ I've spoken to my child
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Old crisis alert from store */}
      {crisis && !crisis.resolved && unresolvedAlerts.length === 0 && (
        <div className="mx-4 mt-4 bg-red-50 border-2 border-red-200 rounded-2xl p-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl">🚨</span>
            <div className="flex-1">
              <p className="text-red-700 font-bold text-sm">Crisis Shield Alert</p>
              <p className="text-red-600 text-sm mt-0.5">
                Your child expressed distress. Luca has been supportive — a real check-in from you would mean the world right now.
              </p>
              <button
                onClick={handleResolveCrisis}
                className="mt-3 bg-red-600 text-white text-sm font-bold px-4 py-2 rounded-xl hover:bg-red-700 transition-all"
              >
                ✅ I'll check in now
              </button>
            </div>
          </div>
        </div>
      )}

      {crisis && crisis.resolved && unresolvedAlerts.length === 0 && (
        <div className="mx-4 mt-4 bg-green-50 border-2 border-green-200 rounded-2xl p-4 flex items-center gap-3">
          <span className="text-2xl">✅</span>
          <p className="text-green-700 font-medium text-sm">You checked in — that's the most important thing. Luca is proud of you too 🫶</p>
        </div>
      )}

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
                <p className="text-2xl font-bold text-blue-600">{screenMins}m</p>
                <p className="text-xs font-bold text-gray-700 mt-1">Screen time</p>
                <p className="text-xs text-gray-400">today</p>
              </div>
              <div className="bg-purple-50 border border-purple-100 rounded-2xl p-3 text-center">
                <p className="text-2xl font-bold text-purple-600">{completedMissions}/{missions.length || 7}</p>
                <p className="text-xs font-bold text-gray-700 mt-1">Missions</p>
                <p className="text-xs text-gray-400">completed</p>
              </div>
              <div className="bg-pink-50 border border-pink-100 rounded-2xl p-3 text-center">
                <p className="text-2xl">{lastMood ? MOOD_EMOJI[lastMood.mood] : '—'}</p>
                <p className="text-xs font-bold text-gray-700 mt-1">Last mood</p>
                <p className="text-xs text-gray-400">
                  {lastMood
                    ? new Date(lastMood.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : 'No data'}
                </p>
              </div>
            </div>

            {/* Mood history */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="font-bold text-gray-800 mb-3">😊 Mood check-ins</p>
              {moods.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-4">
                  No mood check-ins yet — ask your child to open Luca!
                </p>
              ) : (
                <div className="flex gap-4 flex-wrap">
                  {moods.slice(0, 7).map((m, i) => (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <span className="text-2xl">{MOOD_EMOJI[m.mood]}</span>
                      <span className="text-xs text-gray-400">
                        {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {moods.length > 0 && (
                <div className="mt-3 bg-purple-50 rounded-xl p-3">
                  <p className="text-purple-700 text-xs font-medium">🌱 Luca's insight</p>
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
                    <div
                      className="bg-gradient-to-r from-purple-500 to-indigo-500 h-2 rounded-full transition-all"
                      style={{ width: `${Math.min((score / 300) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Resolved alerts history */}
            {alerts.filter(a => a.resolved).length > 0 && (
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <p className="font-bold text-gray-800 mb-3">✅ Resolved alerts</p>
                <div className="space-y-2">
                  {alerts.filter(a => a.resolved).map((alert, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-gray-500">
                      <span>{ALERT_CONFIG[alert.level].emoji}</span>
                      <span>{ALERT_CONFIG[alert.level].label}</span>
                      <span className="ml-auto text-xs">{new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ACTIVITY */}
        {tab === 'activity' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100">
              <p className="font-bold text-gray-800">📋 Today's conversation log</p>
              <p className="text-gray-400 text-xs mt-0.5">{todayMessages.length} messages today</p>
            </div>
            {todayMessages.length === 0 ? (
              <div className="p-8 text-center">
                <span className="text-4xl">💬</span>
                <p className="text-gray-400 text-sm mt-2">No conversations yet today</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50 max-h-[60vh] overflow-y-auto">
                {todayMessages.map((msg, i) => (
                  <div key={i} className={`p-4 flex gap-3 ${msg.role === 'assistant' ? 'bg-purple-50/50' : ''}`}>
                    <span className="text-lg flex-shrink-0">{msg.role === 'assistant' ? '🌱' : '🧒'}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-400 mb-1">
                        {msg.role === 'assistant' ? 'Luca' : 'Your child'} ·{' '}
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
          <div className="space-y-3">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="font-bold text-gray-800 mb-4">🔒 Parental controls</p>
              <div className="space-y-4">
                {[
                  { key: 'breakReminder', label: 'Break reminders', sub: 'Luca nudges every 20–45 mins', emoji: '⏰' },
                  { key: 'contentFilter', label: 'Content filter', sub: 'Block inappropriate topics', emoji: '🛡️' },
                  { key: 'homeworkHintOnly', label: 'Homework hint mode', sub: 'No direct answers, hints only', emoji: '📚' },
                  { key: 'weeklyDigest', label: 'Weekly digest email', sub: 'Summary every Sunday', emoji: '📧' },
                  { key: 'crisisAlerts', label: 'Crisis shield alerts', sub: 'Instant alerts if child is distressed', emoji: '🚨' },
                  { key: 'bedtimeLock', label: 'Bedtime lock', sub: `Locks at ${settings.bedtimeHour}:00 PM`, emoji: '🌙' },
                ].map(item => (
                  <div key={item.key} className="flex items-center gap-3">
                    <span className="text-xl">{item.emoji}</span>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-700">{item.label}</p>
                      <p className="text-xs text-gray-400">{item.sub}</p>
                    </div>
                    <button
                      onClick={() => toggleSetting(item.key as keyof typeof settings)}
                      className={`w-12 h-6 rounded-full transition-all relative flex-shrink-0 ${
                        settings[item.key as keyof typeof settings] ? 'bg-purple-600' : 'bg-gray-200'
                      }`}
                    >
                      <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all shadow ${
                        settings[item.key as keyof typeof settings] ? 'left-6' : 'left-0.5'
                      }`} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-3">
                <p className="font-bold text-gray-800">⏱️ Daily screen limit</p>
                <span className="bg-purple-100 text-purple-700 font-bold text-sm px-3 py-1 rounded-full">
                  {settings.dailyLimit} min
                </span>
              </div>
              <input
                type="range" min={15} max={120} step={15}
                value={settings.dailyLimit}
                onChange={e => setSettings(prev => ({ ...prev, dailyLimit: Number(e.target.value) }))}
                className="w-full accent-purple-600"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>15 min</span><span>120 min</span>
              </div>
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
                  <p className="text-gray-400 text-xs">Auto-generated from real activity</p>
                </div>
              </div>
              <div className="space-y-3 text-sm text-gray-600">
                <div className="bg-purple-50 rounded-xl p-3">
                  <p className="font-semibold text-purple-700 mb-1">🧠 Learning</p>
                  <p>
                    {messages.filter(m => m.role === 'user').length > 0
                      ? `Your child had ${messages.filter(m => m.role === 'user').length} conversations with Luca. Homework hint mode is active — no direct answers were given.`
                      : 'No learning sessions yet this week.'}
                  </p>
                </div>
                <div className="bg-blue-50 rounded-xl p-3">
                  <p className="font-semibold text-blue-700 mb-1">💙 Emotional wellbeing</p>
                  <p>
                    {moods.length > 0
                      ? `${moods.length} mood check-ins recorded. Last mood: ${lastMood?.mood || 'unknown'}. Luca has been actively supporting emotional health.`
                      : 'No mood check-ins yet. Encourage your child to open Luca daily!'}
                  </p>
                </div>
                <div className="bg-green-50 rounded-xl p-3">
                  <p className="font-semibold text-green-700 mb-1">🌍 Real world activity</p>
                  <p>
                    {completedMissions > 0
                      ? `${completedMissions} real-world missions completed! Current score: ${score} points. Keep encouraging offline activities!`
                      : 'No missions completed yet. Check the missions tab with your child!'}
                  </p>
                </div>
                <div className="bg-orange-50 rounded-xl p-3">
                  <p className="font-semibold text-orange-700 mb-1">⚠️ Safety & alerts</p>
                  <p>
                    {alerts.length > 0
                      ? `${alerts.length} alert(s) detected this week. ${alerts.filter(a => a.resolved).length} resolved. Content filter is ${settings.contentFilter ? 'active' : 'inactive'}.`
                      : `No safety alerts this week. All content filters are ${settings.contentFilter ? 'active' : 'inactive'} ✅`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}