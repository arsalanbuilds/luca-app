'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [selected, setSelected] = useState<'child' | 'parent' | null>(null);

  return (
    <main className="min-h-screen bg-gradient-to-br from-violet-500 via-purple-500 to-indigo-600 flex flex-col items-center justify-center p-6">
      <div className="mb-8 text-center">
        <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-2xl">
          <span className="text-5xl">🌱</span>
        </div>
        <h1 className="text-5xl font-bold text-white mb-2">Luca</h1>
        <p className="text-purple-100 text-lg">The best friend every child deserves</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md mb-8">
        <button
          onClick={() => setSelected('child')}
          className={`flex-1 p-6 rounded-2xl border-4 transition-all ${
            selected === 'child'
              ? 'bg-white border-yellow-400 scale-105 shadow-2xl'
              : 'bg-white/20 border-white/30 hover:bg-white/30'
          }`}
        >
          <div className="text-5xl mb-3">🧒</div>
          <h2 className={`text-xl font-bold ${selected === 'child' ? 'text-purple-700' : 'text-white'}`}>
            I am a Kid!
          </h2>
          <p className={`text-sm mt-1 ${selected === 'child' ? 'text-purple-500' : 'text-purple-100'}`}>
            Chat with Luca
          </p>
        </button>

        <button
          onClick={() => setSelected('parent')}
          className={`flex-1 p-6 rounded-2xl border-4 transition-all ${
            selected === 'parent'
              ? 'bg-white border-blue-400 scale-105 shadow-2xl'
              : 'bg-white/20 border-white/30 hover:bg-white/30'
          }`}
        >
          <div className="text-5xl mb-3">👨‍👩‍👧</div>
          <h2 className={`text-xl font-bold ${selected === 'parent' ? 'text-blue-700' : 'text-white'}`}>
            I am a Parent
          </h2>
          <p className={`text-sm mt-1 ${selected === 'parent' ? 'text-blue-500' : 'text-purple-100'}`}>
            View dashboard
          </p>
        </button>
      </div>

      {selected && (
        <button
          onClick={() => router.push(selected === 'child' ? '/child' : '/parent')}
          className="bg-white text-purple-700 font-bold text-lg px-10 py-4 rounded-full shadow-2xl hover:scale-105 transition-all"
        >
          {selected === 'child' ? 'Lets go! 🚀' : 'Open Dashboard →'}
        </button>
      )}

      <p className="text-purple-200 text-sm mt-8 text-center max-w-xs">
        Luca helps kids grow up curious, healthy, and happy in a digital world 🌍
      </p>
    </main>
  );
}