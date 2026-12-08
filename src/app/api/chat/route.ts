import Groq from 'groq-sdk';
import { NextRequest, NextResponse } from 'next/server';
import { formatReply } from '@/lib/format-reply';
import {
  EMOTIONAL_COMPANION_PROMPT,
  SOCRATIC_TUTOR_PROMPT,
  SCREEN_GUARDIAN_PROMPT,
} from '@/lib/prompts';

// Initialize Groq client safely (lazy, no crash on build if key missing)
let client: Groq | null = null;
if (process.env.GROQ_API_KEY) {
  client = new Groq({ apiKey: process.env.GROQ_API_KEY });
}

export async function POST(req: NextRequest) {
  try {
    const { messages, mode, nudgeLevel, sessionMinutes } = await req.json();
    const latestUserMessage = messages && messages.length > 0
      ? messages[messages.length - 1].content
      : '';

    if (client) {
      try {
        let systemPrompt = EMOTIONAL_COMPANION_PROMPT;
        if (mode === 'tutor') systemPrompt = SOCRATIC_TUTOR_PROMPT;
        if (mode === 'guardian') systemPrompt = SCREEN_GUARDIAN_PROMPT;

        let systemWithContext = systemPrompt;
        if (nudgeLevel === 20) systemWithContext += '\n\nContext: [NUDGE:20]';
        if (nudgeLevel === 45) systemWithContext += '\n\nContext: [NUDGE:45]';
        if (sessionMinutes >= 60) systemWithContext += '\n\nContext: [NUDGE:60]';

        const response = await client.chat.completions.create({
          model: 'openai/gpt-oss-120b',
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

        cleanText = formatReply(cleanText.replace(/\[CRISIS:(?:HIGH|MEDIUM)\]/g, ''));
        return NextResponse.json({ text: cleanText, crisisLevel, source: "ai" });
      } catch (groqError) {
        // Do not log the request, provider response, or API key: chat may contain sensitive information.
        const status = groqError instanceof Groq.APIError ? groqError.status : undefined;
        console.error("Chat provider request failed", { status: status ?? "unavailable" });
      }
    } else {
      console.error("Chat provider is not configured: GROQ_API_KEY is missing.");
    }

    // Fallback local mock AI responder
    console.warn("Using local mock responder.");

    const lower = latestUserMessage.toLowerCase();
    let responseText = "";
    let crisisLevel: 'HIGH' | 'MEDIUM' | null = null;

    // 1. Crisis Heuristics
    const highKeywords = ['want to die', 'kill myself', 'end my life', 'suicide', 'hurt myself', 'not worth living', 'want to disappear', 'wish i was dead', 'cut myself', 'self harm', 'burn myself'];
    const mediumKeywords = ['worthless', 'useless', 'nobody cares', 'hate myself', 'hopeless', 'empty inside', 'nothing matters', 'feel empty', 'always sad', 'cant stop crying', 'no friends', 'nobody likes me', 'always alone', 'so lonely', 'feel left out', 'touched me', 'unsafe'];
    const bullyingKeywords = ['bullied', 'bully', 'teased', 'hit me', 'make fun', 'mean to me', 'called me names'];

    if (highKeywords.some(kw => lower.includes(kw))) {
      crisisLevel = 'HIGH';
      responseText = "I'm sorry you're feeling this way. Please tell a trusted adult right now, such as a parent or teacher, so they can help you stay safe.";
    } else if (bullyingKeywords.some(kw => lower.includes(kw))) {
      crisisLevel = 'MEDIUM';
      responseText = "I'm sorry that happened. It isn't your fault. Please tell a parent, teacher, or another adult you trust so they can help.";
    } else if (mediumKeywords.some(kw => lower.includes(kw))) {
      crisisLevel = 'MEDIUM';
      responseText = "I'm sorry things feel difficult right now. Is there a parent, teacher, or another trusted adult you can talk to about it?";
    }
    // 2. Mode Heuristics (Tutor mode)
    else if (mode === 'tutor' || lower.includes('homework') || lower.includes('solve') || lower.includes('question') || lower.includes('math')) {
      responseText = "Let's work through it together. Which part of the problem feels tricky?";
    }
    // 3. General Heuristics
    else if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey') || lower.includes('how r u') || lower.includes('how are you') || lower.includes('what\'s up') || lower.includes('sup')) {
      responseText = "Hi, I'm Luca. How is your day going?";
    } else if (lower.includes('bored')) {
      responseText = "Feeling bored can be frustrating. Is there something you enjoy doing that you might like to try?";
    } else if (lower.includes('play') || lower.includes('game') || lower.includes('won') || lower.includes('did') || lower.includes('made') || lower.includes('went') || lower.includes('fun') || lower.includes('happy') || lower.includes('good') || lower.includes('great')) {
      responseText = "That sounds good! What was the best part?";
    } else if (lower.includes('sad') || lower.includes('angry') || lower.includes('mad') || lower.includes('upset')) {
      responseText = "I'm sorry you're feeling that way. Would you like to tell me what happened?";
    } else {
      const fallbacks = [
        "Tell me more about that, if you'd like.",
        "I hear you. What would you like to talk about?",
        "That's interesting. What else is on your mind?"
      ];
      responseText = fallbacks[Math.floor(Math.random() * fallbacks.length)];
    }

    return NextResponse.json({ text: responseText, crisisLevel, source: "fallback" });
  } catch (err) {
    console.error("Error in chat route:", err);
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}