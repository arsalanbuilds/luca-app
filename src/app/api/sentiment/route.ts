import Groq from 'groq-sdk';
import { NextRequest, NextResponse } from 'next/server';

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { message } = await req.json();

    const response = await client.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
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
  } catch {
    return NextResponse.json({ score: 1, flags: [] });
  }
}