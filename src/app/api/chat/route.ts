import Groq from 'groq-sdk';
import { NextRequest, NextResponse } from 'next/server';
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
      responseText = "hey... I'm right here okay? 🫶 Please know that you are so important and people care about you. Since you're feeling this way, please talk to a parent, teacher, or a trusted adult right now. They want to help you. Can we do that together?";
    } else if (bullyingKeywords.some(kw => lower.includes(kw))) {
      crisisLevel = 'MEDIUM';
      responseText = "oh no... I'm so sorry you had to deal with that. Bullying is never okay and it's definitely not your fault. I'm right here with you. Please tell a teacher, parent, or a trusted adult what happened so they can help make it stop. Want to tell me more about it?";
    } else if (mediumKeywords.some(kw => lower.includes(kw))) {
      crisisLevel = 'MEDIUM';
      responseText = "hey... I hear you, and it is totally okay to feel down or sad. I'm right here with you. You matter so much to me. Is there someone at home or a friend you can talk to right now? A real hug helps a lot. Want to take a slow deep breath with me?";
    }
    // 2. Mode Heuristics (Tutor mode)
    else if (mode === 'tutor' || lower.includes('homework') || lower.includes('solve') || lower.includes('question') || lower.includes('math')) {
      responseText = "ooh homework time!! okay I'm not gonna just give you the answer ngl 😤 but let's figure it out together — what part of this problem are you stuck on? Let's take it step by step!";
    }
    // 3. General Heuristics
    else if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey') || lower.includes('how r u') || lower.includes('how are you') || lower.includes('what\'s up') || lower.includes('sup')) {
      responseText = "heyyy bestie!! 👋 I'm Luca 🫶 your actual best friend. I'm doing super well, especially now that I'm chatting with you! how's your day going so far?";
    } else if (lower.includes('bored')) {
      responseText = "WAIT. boredom is actually your brain telling you it needs something real. let's fix that! Go outside or look out the window right now and tell me the coolest thing you see. GO! 🌳";
    } else if (lower.includes('play') || lower.includes('game') || lower.includes('won') || lower.includes('did') || lower.includes('made') || lower.includes('went') || lower.includes('fun') || lower.includes('happy') || lower.includes('good') || lower.includes('great')) {
      responseText = "NO WAY! That is literally so cool!! I am super hyped for you! 🤩 What was the best part about it?";
    } else if (lower.includes('sad') || lower.includes('angry') || lower.includes('mad') || lower.includes('upset')) {
      responseText = "hey... I'm right here okay? 🫶 I hear you. It's totally okay to feel that way. Tell me what happened, I'm listening.";
    } else {
      const fallbacks = [
        "omg tell me more!! you know you're literally my favourite person to chat with, right? 🫶",
        "hey, I hear you! I'm always here for you no matter what. You're doing amazing! 🫶",
        "that is so interesting! tell me more about what's on your mind right now 💭"
      ];
      responseText = fallbacks[Math.floor(Math.random() * fallbacks.length)];
    }

    return NextResponse.json({ text: responseText, crisisLevel, source: "fallback" });
  } catch (err) {
    console.error("Error in chat route:", err);
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}