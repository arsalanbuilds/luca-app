import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, Heart, Home, Leaf, MessageCircle, Sparkles, Star, Sun, Users } from 'lucide-react';

export default function HomePage() {
  return (
    <main className="app-frame landing-frame">
      <aside className="app-sidebar" aria-label="Luca navigation">
        <Link className="sidebar-logo" href="/" aria-label="Luca home"><Leaf size={23} /></Link>
        <div className="sidebar-icons"><span className="sidebar-icon active"><Home size={20} /></span><Link href="/child" className="sidebar-icon" aria-label="Child space"><MessageCircle size={20} /></Link><Link href="/parent" className="sidebar-icon" aria-label="Parent dashboard"><Users size={20} /></Link></div>
        <span className="sidebar-sun"><Sun size={20} /></span>
      </aside>
      <div className="landing-main">
        <header className="landing-topbar"><div className="top-brand"><span className="top-logo"><Leaf size={19} /></span><span>luca<span className="top-dot">.</span></span></div><span className="top-tag">A LITTLE SPACE TO GROW</span><Link href="/parent" className="top-parent">Parent view <ArrowUpRight size={15} /></Link></header>
        <div className="landing-columns">
          <section className="landing-content">
            <div className="section-kicker"><span className="sparkle-badge"><Sparkles size={15} /></span> YOUR LITTLE CORNER OF THE WORLD</div>
            <div className="hero-illustration"><div className="hero-copy"><span className="hero-label">HELLO THERE, FRIEND <Sun size={14} /></span><h1>A little space<br />for big feelings.</h1><p>Check in, get curious, and make room for a little joy today.</p><Link href="/child" className="primary-pill">Come say hello <ArrowRight size={17} /></Link></div></div>
            <div className="section-heading"><div><span className="section-overline">A LITTLE SOMETHING FOR YOU</span><h2>What feels good today?</h2></div><Link href="/child" className="text-link">Explore Luca <ArrowRight size={15}/></Link></div>
            <div className="feature-grid">
              <div className="feature-card feature-mint"><span className="feature-icon"><Heart size={21}/></span><span className="feature-blob blob-mint">☺</span><strong>Check in</strong><small>All feelings welcome</small><span className="feature-arrow"><ArrowUpRight size={15}/></span></div>
              <div className="feature-card feature-lilac"><span className="feature-icon"><MessageCircle size={21}/></span><span className="feature-blob blob-lilac">✦</span><strong>Have a chat</strong><small>Say what is on your mind</small><span className="feature-arrow"><ArrowUpRight size={15}/></span></div>
              <div className="feature-card feature-peach"><span className="feature-icon"><Star size={21}/></span><span className="feature-blob blob-peach">✿</span><strong>Little missions</strong><small>Make a little magic</small><span className="feature-arrow"><ArrowUpRight size={15}/></span></div>
            </div>
          </section>
          <aside className="landing-side">
            <div className="side-intro"><span className="side-avatar"><Leaf size={23}/></span><div><strong>Meet Luca</strong><small>Your friendly space</small></div><span className="side-spark">✳</span></div>
            <div className="side-block"><div className="side-heading"><h2>Little reminders</h2><span>FOR TODAY</span></div><div className="reminder"><span className="reminder-icon mint"><Sun size={19}/></span><div><strong>Take a little pause</strong><small>One breath at a time</small></div></div><div className="reminder"><span className="reminder-icon yellow"><Sparkles size={19}/></span><div><strong>Celebrate small wins</strong><small>They add up, you know</small></div></div><div className="reminder"><span className="reminder-icon peach"><Heart size={19}/></span><div><strong>Feel what you feel</strong><small>Every feeling is welcome</small></div></div></div>
            <div className="side-note"><span><BookOpen size={19}/></span><h3>A note for grown-ups</h3><p>See check-ins and explore the parent dashboard.</p><Link href="/parent">Take a look <ArrowRight size={14}/></Link></div>
            <p className="side-bottom">Made for little moments that matter <span>✳</span></p>
          </aside>
        </div>
      </div>
    </main>
  );
}
