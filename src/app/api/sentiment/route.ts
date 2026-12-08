import Groq from 'groq-sdk';
import { NextRequest, NextResponse } from 'next/server';

// Initialize Groq client safely (lazy, no crash on build if key missing)
let client: Groq | null = null;
if (process.env.GROQ_API_KEY) {
  client = new Groq({ apiKey: process.env.GROQ_API_KEY });
}

export async function POST(req: NextRequest) {
  try {
    const { message } = await req.json();

    if (client) {
      try {
        const response = await client.chat.completions.create({
          model: 'openai/gpt-oss-120b',
          max_tokens: 100,
          messages: [
            {
              role: 'system',
              content: `You are a child safety sentiment analyser. Score the following message from a child on a scale of 1-10 for emotional distress (10 = highest risk). Only respond with a JSON object like: {"score": 7, "flags": ["sadness", "isolation"]}. Nothing else. No markdown, no backticks, just the raw JSON.`,
            },
            {
              role: 'user',
              content: message,
            },
          ],
        });

        const raw = response.choices[0]?.message?.content || '{"score":1,"flags":[]}';
        const parsed = JSON.parse(raw);
        return NextResponse.json(parsed);
      } catch (groqError) {
        console.error("Groq API call failed, falling back to local mock sentiment analyzer:", groqError);
      }
    }

    // Fallback local mock sentiment analyzer
    console.warn("Using local mock sentiment analyzer.");

    const lower = message.toLowerCase();
    let score = 1;
    let flags: string[] = [];

    const highKeywords = ['want to die', 'kill myself', 'end my life', 'suicide', 'hurt myself', 'not worth living', 'want to disappear', 'wish i was dead', 'cut myself', 'self harm', 'burn myself'];
    const mediumKeywords = ['worthless', 'useless', 'nobody cares', 'hate myself', 'hopeless', 'empty inside', 'nothing matters', 'feel empty', 'always sad', 'cant stop crying', 'no friends', 'nobody likes me', 'always alone', 'so lonely', 'feel left out', 'being bullied', 'bully', 'touched me', 'unsafe'];

    if (highKeywords.some(kw => lower.includes(kw))) {
      score = 9;
      flags = ['self_harm', 'hopelessness'];
    } else if (mediumKeywords.some(kw => lower.includes(kw))) {
      score = 6;
      flags = ['sadness', 'isolation'];
    } else if (lower.includes('bored') || lower.includes('meh')) {
      score = 3;
      flags = ['boredom'];
    }

    return NextResponse.json({ score, flags });
  } catch {
    return NextResponse.json({ score: 1, flags: [] });
  }
}