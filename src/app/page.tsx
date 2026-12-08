import Link from 'next/link';
import { ArrowRight, Heart, Leaf, Sparkles, Users } from 'lucide-react';

export default function HomePage() {
  return (
    <main className="choose-page">
      <header className="choose-header"><div className="top-brand"><span className="top-logo"><Leaf size={19}/></span>luca<span className="top-dot">.</span></div><span>A LITTLE SPACE TO GROW</span></header>
      <div className="choose-layout">
        <section className="choose-welcome">
          <div className="choose-intro"><span className="section-overline"><Sparkles size={15}/> WELCOME TO LUCA</span><h1>A little space for<br/>big feelings.</h1><p>A place to check in, find a little joy, and grow together.</p></div>
          <div className="choose-illustration" role="img" aria-label="A child and dog enjoying a sunny garden"/>
        </section>
        <section className="choose-panel" aria-labelledby="choose-heading">
          <span className="choose-panel-icon"><Heart size={24}/></span>
          <span className="section-overline">LET&#39;S GET STARTED</span><h2 id="choose-heading">Who&#39;s here today?</h2><p>Choose your space to continue.</p>
          <div className="choose-options">
            <Link href="/child" className="choose-option child-choice"><span className="choice-icon"><Sparkles size={24}/></span><span><strong>I&#39;m a child</strong><small>Chat, check in and explore</small></span><ArrowRight className="choice-arrow" size={20}/></Link>
            <Link href="/parent" className="choose-option parent-choice"><span className="choice-icon"><Users size={24}/></span><span><strong>I&#39;m a parent</strong><small>Visit the parent dashboard</small></span><ArrowRight className="choice-arrow" size={20}/></Link>
          </div>
          <p className="choose-footer">A little care goes a long way <span>✳</span></p>
        </section>
      </div>
    </main>
  );
}
