'use client';

import { useState, useRef, useEffect } from 'react';
import { addMood, addMessage, updateMissions, updateScore, getStore } from '@/lib/store';
import { detectCrisis, saveAlert, sendParentNotification, requestNotificationPermission, ALERT_CONFIG } from '@/lib/alerts';

const REAL_WORLD_PROMPTS = [
  "go find the most interesting thing within 10 steps of you 👀",
  "take 3 deep breaths and notice what you smell 🌬️",
  "do 10 jumping jacks RIGHT NOW ⚡",
  "look outside — what's the coolest thing you can see? 🌳",
  "go give someone at home a hug 🫶",
  "find something blue, something round, and something soft 🔵",
];

const MOODS = [
  { emoji: '🤩', label: 'Amazing!', value: 'great' },
  { emoji: '😊', label: 'Good', value: 'happy' },
  { emoji: '😐', label: 'Meh', value: 'ok' },
  { emoji: '😢', label: 'Sad', value: 'sad' },
  { emoji: '😤', label: 'Angry', value: 'angry' },
];

const INITIAL_MISSIONS = [
  { id: 1, title: 'Go outside & find 3 cool things', emoji: '🌳', points: 20, done: false },
  { id: 2, title: 'Help someone at home today', emoji: '🤝', points: 15, done: false },
  { id: 3, title: 'Do 20 jumping jacks', emoji: '⚡', points: 10, done: false },
  { id: 4, title: 'Call or talk to a friend IRL', emoji: '📞', points: 15, done: false },
  { id: 5, title: 'Draw something you saw today', emoji: '🎨', points: 10, done: false },
  { id: 6, title: 'Play outside for 15 mins', emoji: '🏃', points: 25, done: false },
  { id: 7, title: 'Cook or help make something', emoji: '🍳', points: 15, done: false },
];

export default function ChildApp() {
  const [screen, setScreen] = useState<'mood' | 'chat' | 'missions' | 'score'>('mood');
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [usingSimpleReplies, setUsingSimpleReplies] = useState(false);
  const [mode, setMode] = useState<'emotional' | 'tutor'>('emotional');
  const [score, setScore] = useState(120);
  const [missions, setMissions] = useState(INITIAL_MISSIONS);
  const [sessionMinutes] = useState(12);
  const [moodDone, setMoodDone] = useState(false);
  const [promptIndex] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    requestNotificationPermission();
    const loadStore = async () => {
      const stored = await getStore();
      if (stored.score) setScore(stored.score);
      if (stored.missions && stored.missions.length > 0) {
        setMissions(stored.missions.map((m) => ({
          id: m.id,
          title: m.title,
          emoji: m.emoji,
          points: m.points,
          done: m.done,
        })));
      }
    };
    loadStore();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleMoodSelect = async (mood: typeof MOODS[0]) => {
    setSelectedMood(mood.value);
    setMoodDone(true);
    await addMood(mood.value, mood.emoji);
    const moodMessages: Record<string, string> = {
      great: "I'm feeling absolutely amazing today!! 🤩",
      happy: "I'm feeling pretty good today 😊",
      ok: "Feeling kinda meh today honestly 😐",
      sad: "I'm feeling sad today 😢",
      angry: "I'm really angry right now 😤",
    };
    const userMsg = moodMessages[mood.value];
    const newMessages = [{ role: 'user', content: userMsg }];
    setMessages(newMessages);
    await addMessage('user', userMsg);
    setLoading(true);
    setScreen('chat');
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages, mode: 'emotional', sessionMinutes }),
      });
      if (!res.ok) throw new Error("HTTP error " + res.status);
      const data = await res.json();
      if (!data || data.text === undefined) throw new Error("Invalid response content");
      setUsingSimpleReplies(data.source === 'fallback');
      setMessages(prev => [...prev, { role: 'assistant', content: data.text }]);
      await addMessage('assistant', data.text, data.crisisLevel);
    } catch (e) {
      console.error("Fetch failed in handleMoodSelect, falling back:", e);
      setUsingSimpleReplies(true);
      const fallback = "HEY!! So glad you're here 🫶 tell me everything, what's going on??";
      setMessages(prev => [...prev, { role: 'assistant', content: fallback }]);
      await addMessage('assistant', fallback);
    }
    setLoading(false);
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMessage = input.trim();
    setInput('');
    const crisisLevel = detectCrisis(userMessage);
    if (crisisLevel) {
      const alert = {
        level: crisisLevel,
        message: ALERT_CONFIG[crisisLevel].label,
        child_message: userMessage,
        resolved: false,
      };
      await saveAlert(alert);
      sendParentNotification({ ...alert, level: crisisLevel });
    }
    const newMessages = [...messages, { role: 'user', content: userMessage }];
    setMessages(newMessages);
    await addMessage('user', userMessage);
    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages, mode, sessionMinutes }),
      });
      if (!res.ok) throw new Error("HTTP error " + res.status);
      const data = await res.json();
      if (!data || data.text === undefined) throw new Error("Invalid response content");
      setUsingSimpleReplies(data.source === 'fallback');
      setMessages(prev => [...prev, { role: 'assistant', content: data.text }]);
      await addMessage('assistant', data.text, data.crisisLevel);
    } catch (e) {
      console.error("Fetch failed in sendMessage, falling back:", e);
      setUsingSimpleReplies(true);
      const fallback = "omg sorry give me a sec and try again!! 😭";
      setMessages(prev => [...prev, { role: 'assistant', content: fallback }]);
      await addMessage('assistant', fallback);
    }
    setLoading(false);
  };

  const completeMission = async (id: number, points: number) => {
    const updated = missions.map(m => m.id === id ? { ...m, done: true } : m);
    setMissions(updated);
    const newScore = score + points;
    setScore(newScore);
    await updateMissions(updated);
    await updateScore(newScore);
  };

  const completedCount = missions.filter(m => m.done).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-500 via-purple-500 to-indigo-600 flex flex-col max-w-sm mx-auto relative overflow-hidden">
      <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      <div className="absolute bottom-20 left-0 w-32 h-32 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2 pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between p-4 pt-10 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-xl">
            <span className="text-2xl">🌱</span>
          </div>
          <div>
            <p className="text-white font-bold text-xl leading-none">Luca</p>
            <p className="text-purple-200 text-xs">your best friend 🫶</p>
          </div>
        </div>
        <div className="bg-white/20 backdrop-blur rounded-2xl px-4 py-2 border border-white/30">
          <p className="text-white font-bold text-sm">⭐ {score}</p>
          <p className="text-purple-200 text-xs text-center">points</p>
        </div>
      </div>

      {/* Nav */}
      <div className="flex mx-4 bg-white/15 backdrop-blur rounded-2xl p-1 mb-4 relative z-10">
        {[
          { key: 'mood', emoji: '😊', label: 'Mood' },
          { key: 'chat', emoji: '💬', label: 'Chat' },
          { key: 'missions', emoji: '🎯', label: 'Missions' },
          { key: 'score', emoji: '🏆', label: 'Score' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setScreen(tab.key as typeof screen)}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              screen === tab.key ? 'bg-white text-purple-700 shadow-lg scale-105' : 'text-white/80 hover:text-white'
            }`}
          >
            <div>{tab.emoji}</div>
            <div>{tab.label}</div>
          </button>
        ))}
      </div>

      <div className="flex-1 mx-4 mb-6 relative z-10">

        {/* MOOD */}
        {screen === 'mood' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl p-6 shadow-2xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-14 h-14 bg-gradient-to-br from-purple-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-2xl">🌱</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-800">Hey bestie!! 👋</h2>
                  <p className="text-gray-400 text-sm">how are you feeling rn?</p>
                </div>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {MOODS.map(mood => (
                  <button
                    key={mood.value}
                    onClick={() => handleMoodSelect(mood)}
                    className={`flex flex-col items-center p-2 rounded-2xl transition-all hover:scale-110 ${
                      selectedMood === mood.value ? 'bg-purple-50 scale-110 ring-2 ring-purple-400' : ''
                    }`}
                  >
                    <span className="text-3xl">{mood.emoji}</span>
                    <span className="text-xs text-gray-500 mt-1 font-medium">{mood.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="bg-white/20 backdrop-blur rounded-3xl p-4 border border-white/30">
              <p className="text-white font-bold text-sm mb-1">🌟 Luca&#39;s challenge for today</p>
              <p className="text-purple-100 text-sm">Go outside and find 3 interesting things. Come back and tell me about them — I wanna know EVERYTHING!! 🌳</p>
            </div>
            {moodDone && (
              <div className="bg-green-400/20 backdrop-blur rounded-3xl p-4 border border-green-300/30">
                <p className="text-white font-bold text-sm">✅ Mood checked in! +5 pts earned 🎉</p>
              </div>
            )}
          </div>
        )}

        {/* CHAT */}
        {screen === 'chat' && (
          <div className="bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden" style={{ height: '70vh' }}>
            <div className="flex gap-2 p-3 bg-gray-50 border-b border-gray-100">
              <button onClick={() => setMode('emotional')} className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${mode === 'emotional' ? 'bg-purple-600 text-white shadow-lg' : 'bg-gray-100 text-gray-500'}`}>
                🫶 Talk to Luca
              </button>
              <button onClick={() => setMode('tutor')} className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${mode === 'tutor' ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-100 text-gray-500'}`}>
                📚 Homework Help
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && (
                <div className="text-center mt-8">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-400 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                    <span className="text-3xl">🌱</span>
                  </div>
                  <p className="text-gray-700 font-bold">heyyy!! I&#39;m Luca 🫶</p>
                  <p className="text-gray-400 text-sm mt-1">your actual best friend.<br />tell me anything!!</p>
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={i} className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 bg-gradient-to-br from-purple-400 to-indigo-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow">
                      <span className="text-sm">🌱</span>
                    </div>
                  )}
                  <div className={`max-w-xs px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-br from-purple-500 to-indigo-600 text-white rounded-br-sm shadow-lg'
                      : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {usingSimpleReplies && (
                <p role="status" className="mx-3 my-2 text-center text-xs text-gray-600">Luca is using simple replies right now.</p>
              )}
              {loading && (
                <div className="flex items-end gap-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-400 to-indigo-500 rounded-xl flex items-center justify-center shadow">
                    <span className="text-sm">🌱</span>
                  </div>
                  <div className="bg-gray-100 px-4 py-3 rounded-2xl rounded-bl-sm">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
            <div className="p-3 border-t border-gray-100 bg-white flex gap-2 items-center">
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage()}
                placeholder={mode === 'emotional' ? "tell luca anything... 🫶" : "paste your homework here..."}
                className="flex-1 bg-gray-100 rounded-2xl px-4 py-2.5 text-sm outline-none text-gray-700 placeholder-gray-400"
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg disabled:opacity-40 transition-all hover:scale-105"
              >
                <span className="text-lg">↑</span>
              </button>
            </div>
          </div>
        )}

        {/* MISSIONS */}
        {screen === 'missions' && (
          <div className="space-y-3">
            <div className="bg-gradient-to-r from-orange-400 to-pink-500 rounded-3xl p-4 shadow-xl">
              <p className="text-white font-bold text-sm mb-1">⚡ Luca&#39;s spark for right now!</p>
              <p className="text-orange-100 text-sm">{REAL_WORLD_PROMPTS[promptIndex]}</p>
            </div>
            <div className="bg-white rounded-3xl p-5 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">Missions 🎯</h2>
                  <p className="text-gray-400 text-sm">{completedCount}/{missions.length} done today</p>
                </div>
                <div className="bg-purple-100 rounded-2xl px-3 py-2 text-center">
                  <p className="text-purple-700 font-bold text-lg">{Math.round((completedCount / missions.length) * 100)}%</p>
                  <p className="text-purple-400 text-xs">done</p>
                </div>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2 mb-4">
                <div className="bg-gradient-to-r from-purple-500 to-indigo-500 h-2 rounded-full transition-all duration-500" style={{ width: `${(completedCount / missions.length) * 100}%` }} />
              </div>
              <div className="space-y-2">
                {missions.map(mission => (
                  <div key={mission.id} className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${mission.done ? 'bg-green-50 border-2 border-green-200' : 'bg-gray-50 border-2 border-transparent'}`}>
                    <span className="text-2xl">{mission.emoji}</span>
                    <div className="flex-1">
                      <p className={`text-sm font-semibold ${mission.done ? 'text-green-600 line-through' : 'text-gray-700'}`}>{mission.title}</p>
                      <p className="text-xs text-purple-400 font-medium">+{mission.points} pts</p>
                    </div>
                    {mission.done ? (
                      <span className="text-xl">✅</span>
                    ) : (
                      <button onClick={() => completeMission(mission.id, mission.points)} className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow hover:scale-105 transition-all">
                        Done!
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SCORE */}
        {screen === 'score' && (
          <div className="space-y-3">
            <div className="bg-white rounded-3xl p-6 shadow-2xl text-center">
              <h2 className="text-xl font-bold text-gray-800 mb-4">My Score 🏆</h2>
              <div className="w-36 h-36 rounded-3xl bg-gradient-to-br from-purple-500 to-indigo-600 flex flex-col items-center justify-center mx-auto mb-4 shadow-2xl">
                <span className="text-4xl font-black text-white">{score}</span>
                <span className="text-purple-200 text-sm font-medium">points</span>
              </div>
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="bg-orange-50 rounded-2xl p-3">
                  <p className="text-2xl font-black text-orange-500">7🔥</p>
                  <p className="text-xs text-gray-400 font-medium">day streak</p>
                </div>
                <div className="bg-green-50 rounded-2xl p-3">
                  <p className="text-2xl font-black text-green-500">{completedCount}✅</p>
                  <p className="text-xs text-gray-400 font-medium">missions</p>
                </div>
                <div className="bg-blue-50 rounded-2xl p-3">
                  <p className="text-2xl font-black text-blue-500">12m</p>
                  <p className="text-xs text-gray-400 font-medium">screen time</p>
                </div>
              </div>
            </div>
            <div className="bg-white/20 backdrop-blur rounded-3xl p-4 border border-white/30">
              <p className="text-white font-bold text-sm">🌱 Luca says...</p>
              <p className="text-purple-100 text-sm mt-1">&quot;omg you&#39;re doing SO well!! keep going, I&#39;m literally so proud of you rn 🫶✨&quot;</p>
            </div>
            <div className="bg-white rounded-3xl p-4 shadow-xl">
              <p className="text-gray-700 font-bold text-sm mb-3">🌍 Real World Score breakdown</p>
              {[
                { label: 'Physical activity', emoji: '🏃', pct: Math.min(completedCount * 15, 100) },
                { label: 'Social time', emoji: '🤝', pct: Math.min(completedCount * 10, 100) },
                { label: 'Creative time', emoji: '🎨', pct: Math.min(completedCount * 12, 100) },
                { label: 'Learning', emoji: '📚', pct: Math.min(messages.length * 5, 100) },
              ].map(item => (
                <div key={item.label} className="mb-2">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>{item.emoji} {item.label}</span>
                    <span>{item.pct}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5">
                    <div className="bg-gradient-to-r from-purple-400 to-indigo-500 h-1.5 rounded-full transition-all" style={{ width: `${item.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}