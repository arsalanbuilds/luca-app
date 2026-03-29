import Groq from 'groq-sdk';
import { NextRequest, NextResponse } from 'next/server';
import {
  EMOTIONAL_COMPANION_PROMPT,
  SOCRATIC_TUTOR_PROMPT,
  SCREEN_GUARDIAN_PROMPT,
} from '@/lib/prompts';

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { messages, mode, nudgeLevel, sessionMinutes } = await req.json();

    let systemPrompt = EMOTIONAL_COMPANION_PROMPT;
    if (mode === 'tutor') systemPrompt = SOCRATIC_TUTOR_PROMPT;
    if (mode === 'guardian') systemPrompt = SCREEN_GUARDIAN_PROMPT;

    let systemWithContext = systemPrompt;
    if (nudgeLevel === 20) systemWithContext += '\n\nContext: [NUDGE:20]';
    if (nudgeLevel === 45) systemWithContext += '\n\nContext: [NUDGE:45]';
    if (sessionMinutes >= 60) systemWithContext += '\n\nContext: [NUDGE:60]';

    const response = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1024,
      messages: [
        { role: 'system', content: systemWithContext },
        ...messages.map((m: { role: string; content: string }) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
      ],
    });

    const rawText = response.choices[0]?.message?.content || '';

    let crisisLevel = null;
    let cleanText = rawText;
    if (rawText.includes('[CRISIS:HIGH]')) {
      crisisLevel = 'HIGH';
      cleanText = rawText.replace('[CRISIS:HIGH]', '').trim();
    } else if (rawText.includes('[CRISIS:MEDIUM]')) {
      crisisLevel = 'MEDIUM';
      cleanText = rawText.replace('[CRISIS:MEDIUM]', '').trim();
    }

    return NextResponse.json({ text: cleanText, crisisLevel });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}