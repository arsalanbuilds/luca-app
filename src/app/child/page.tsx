'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Angry, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Frown, Heart, Home, Laugh, Leaf, Meh, MessageCircle, Smile, Sparkles, Star, Sun, Target, Users } from 'lucide-react';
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
  const [sessionMinutes, setSessionMinutes] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setSessionMinutes(value => value + 1), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const [moodDone, setMoodDone] = useState(false);
  const [promptIndex] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    requestNotificationPermission();
    const loadStore = async () => {
      const stored = await getStore();
      setScore(stored.score);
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
      if (data.crisisLevel === 'HIGH' || data.crisisLevel === 'MEDIUM') {
        await saveAlert({ level: data.crisisLevel, message: data.crisisLevel === 'HIGH' ? ALERT_CONFIG.HIGH.label : ALERT_CONFIG.MEDIUM.label, child_message: userMsg, resolved: false });
      }
      setMessages(prev => [...prev, { role: 'assistant', content: data.text }]);
      await addMessage('assistant', data.text);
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
      if (!crisisLevel && (data.crisisLevel === 'HIGH' || data.crisisLevel === 'MEDIUM')) {
        await saveAlert({ level: data.crisisLevel, message: data.crisisLevel === 'HIGH' ? ALERT_CONFIG.HIGH.label : ALERT_CONFIG.MEDIUM.label, child_message: userMessage, resolved: false });
      }
      setMessages(prev => [...prev, { role: 'assistant', content: data.text }]);
      await addMessage('assistant', data.text);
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

  const moodFaces = [Laugh, Smile, Meh, Frown, Angry];
  const navigation = [
    { key: 'mood', label: 'Today', icon: Home },
    { key: 'chat', label: 'Chat', icon: MessageCircle },
    { key: 'missions', label: 'Missions', icon: Target },
    { key: 'score', label: 'My score', icon: Star },
  ] as const;

  return (
    <main className="app-frame kid-layout">
      <aside className="app-sidebar kid-sidebar" aria-label="Luca navigation">
        <Link className="sidebar-logo" href="/" aria-label="Luca home"><Leaf size={23}/></Link>
        <nav className="sidebar-icons" aria-label="Your space">
          {navigation.map(({ key, label, icon: Icon }) => <button key={key} className={`sidebar-icon ${screen === key ? 'active' : ''}`} onClick={() => setScreen(key)} aria-label={label} aria-current={screen === key ? 'page' : undefined}><Icon size={20}/><span>{label}</span></button>)}
        </nav>
        <Link href="/parent" className="sidebar-sun" aria-label="Parent view"><Users size={20}/><span>Parent view</span></Link>
      </aside>
      <div className="kid-main">
        <header className="kid-topbar"><Link href="/" className="kid-brand"><span><Leaf size={19}/></span> luca<span className="top-dot">.</span></Link><div className="kid-points"><Star size={15} fill="currentColor"/> {score} <small>points</small></div><Link href="/" className="kid-switch">Switch view <ArrowRight size={14}/></Link></header>
        <div className="kid-columns">
          <section className="kid-content">
            {screen === 'mood' && <>
              <div className="kid-heading"><div><span className="section-overline">YOUR LITTLE SPACE</span><h1>Hey there, friend <Sun size={24} className="heading-sun"/></h1><p>What would make today a little brighter?</p></div><span className="day-badge"><Sparkles size={16}/> A FRESH START</span></div>
              <div className="kid-hero"><div className="kid-hero-copy"><span>YOUR MOMENT TO GROW</span><h2>A little joy,<br/>every day.</h2><p>Big adventures start with small steps.</p><button onClick={() => setScreen('missions')}>Find a mission <ArrowRight size={15}/></button></div></div>
              <div className="content-title"><div><span className="section-overline">LET&#39;S CHECK IN</span><h2>How are you feeling?</h2></div><span>Every feeling belongs here.</span></div>
              <div className="mood-row">{MOODS.map((mood, index) => { const Face = moodFaces[index]; return <button key={mood.value} onClick={() => handleMoodSelect(mood)} aria-pressed={selectedMood === mood.value} className={`mood-option mood-${index}`}><span><Face size={28} strokeWidth={1.8} aria-hidden="true" /></span><strong>{mood.label}</strong></button>; })}</div>
              {moodDone && <p className="checkin-note" role="status">Your check-in is saved. Thanks for sharing.</p>}
              <div className="content-title quick-title"><div><span className="section-overline">PICK A LITTLE ADVENTURE</span><h2>Things to do</h2></div></div>
              <div className="quick-grid"><button className="quick-card quick-lilac" onClick={() => setScreen('chat')}><span><MessageCircle size={22}/></span><strong>Talk with Luca</strong><small>Share what is on your mind</small><ArrowRight size={17}/></button><button className="quick-card quick-mint" onClick={() => setScreen('missions')}><span><Sparkles size={22}/></span><strong>Try a mission</strong><small>Find a little real-world fun</small><ArrowRight size={17}/></button></div>
            </>}
            {screen === 'chat' && <div className="chat-panel"><div className="panel-header"><div><span className="section-overline">A SPACE FOR YOU</span><h1>Talk with Luca</h1><p>Your friendly AI companion.</p></div><span className="panel-icon"><MessageCircle size={25}/></span></div><div className="chat-modes"><button aria-pressed={mode === 'emotional'} onClick={() => setMode('emotional')}>A little chat</button><button aria-pressed={mode === 'tutor'} onClick={() => setMode('tutor')}><BookOpen size={15}/> Homework help</button></div><div className="conversation" aria-live="polite">{messages.length === 0 && <div className="chat-empty"><span><Leaf size={30}/></span><h2>Hi, I am Luca!</h2><p>Tell me what is on your mind.</p></div>}{messages.map((msg,i)=><div key={i} className={`chat-row ${msg.role === 'user' ? 'own' : ''}`}>{msg.role === 'assistant' && <span className="chat-avatar"><Leaf size={16}/></span>}<div className="chat-bubble">{msg.content}</div></div>)}{usingSimpleReplies && <p className="chat-status" role="status">Luca is using simple replies right now.</p>}{loading && <div className="chat-status" role="status">Luca is thinking…</div>}<div ref={messagesEndRef}/></div><div className="chat-compose"><input aria-label={mode === 'emotional' ? 'Message Luca' : 'Homework question'} value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMessage()} placeholder={mode === 'emotional' ? 'Write a little message...' : 'What are you working on?'} /><button aria-label="Send message" onClick={sendMessage} disabled={loading || !input.trim()}><ArrowUp size={21}/></button></div></div>}
            {screen === 'missions' && <div className="section-panel"><div className="panel-header"><div><span className="section-overline">SMALL ADVENTURES AWAIT</span><h1>Little missions</h1><p>{completedCount} of {missions.length} completed</p></div><span className="panel-icon peach"><Target size={25}/></span></div><div className="mission-feature"><Sparkles size={20}/><div><strong>A little spark for right now</strong><p>{REAL_WORLD_PROMPTS[promptIndex]}</p></div></div><div className="mission-list">{missions.map(mission=><div key={mission.id} className={`mission-row ${mission.done ? 'mission-done' : ''}`}><span className="mission-emoji">{mission.emoji}</span><div><strong>{mission.title}</strong><small>+{mission.points} points</small></div>{mission.done ? <span className="done-label">Done ✓</span> : <button onClick={() => completeMission(mission.id,mission.points)}>Done!</button>}</div>)}</div></div>}
            {screen === 'score' && <div className="section-panel score-panel"><div className="panel-header"><div><span className="section-overline">EVERY LITTLE WIN COUNTS</span><h1>Your growing score</h1><p>Look at all the good things you have done.</p></div><span className="panel-icon yellow"><Star size={25}/></span></div><div className="score-hero"><span><Star size={27} fill="currentColor"/></span><strong>{score}</strong><small>points and counting</small></div><div className="score-grid"><div><strong>{completedCount}</strong><small>missions done</small></div><div><strong>{sessionMinutes}m</strong><small>this session</small></div><div><strong>—</strong><small>streak coming soon</small></div></div></div>}
          </section>
          <aside className="kid-aside"><div className="side-intro"><span className="side-avatar"><Leaf size={23}/></span><div><strong>Hey, friend!</strong><small>Make yourself at home</small></div><span className="side-spark">✳</span></div><div className="side-block"><div className="side-heading"><h2>Today with Luca</h2><span>YOUR SPACE</span></div><div className="reminder"><span className="reminder-icon mint"><Heart size={19}/></span><div><strong>Check in with yourself</strong><small>Every feeling is okay</small></div></div><div className="reminder"><span className="reminder-icon yellow"><Sun size={19}/></span><div><strong>Find a little sunshine</strong><small>Try a real-world mission</small></div></div><div className="reminder"><span className="reminder-icon peach"><Star size={19}/></span><div><strong>Celebrate small wins</strong><small>{completedCount} missions complete</small></div></div></div><div className="side-note"><span><Heart size={19}/></span><h3>A little reminder</h3><p>It is okay to take things one little step at a time.</p><Link href="/parent">Parent view <ArrowRight size={14}/></Link></div><Link className="back-link" href="/"><ArrowLeft size={14}/> Back to welcome</Link></aside>
        </div>
        <nav className="kid-bottom-nav" aria-label="Your space">{navigation.map(({key,label,icon:Icon})=><button key={key} className={screen === key ? 'active' : ''} onClick={() => setScreen(key)} aria-current={screen === key ? 'page' : undefined}><Icon size={19}/><span>{label}</span></button>)}</nav>
      </div>
    </main>
  );
}
