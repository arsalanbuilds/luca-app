<p align="center"><img src="public/luca-icon.png" alt="Luca mascot" width="112" /></p>

<h1 align="center">Luca</h1>
<p align="center"><strong>A little space for big feelings.</strong></p>
<p align="center">A prototype that brings mood check-ins, supportive conversation, and real-world activities together in a playful interface for children and their families.</p>
<p align="center"><a href="https://luca-app.vercel.app/">Explore the live demo</a> · <a href="#getting-started">Run locally</a> · <a href="#current-scope">Current scope</a></p>

---

## A look inside Luca

![Luca welcome page and mobile mood check-in](docs/screenshots/luca-preview.webp)

## Explore Luca

Choose **Child** or **Parent** on the welcome screen. The child experience opens with a mood check-in and uses a mobile-style layout; the parent dashboard shows the information available to this prototype.

- **Mood check-ins:** choose a feeling and start a conversation.
- **Chat and homework help:** talk with Luca or ask for a hint in homework mode. Groq powers responses when configured; a simple fallback is used if it is unavailable.
- **Little missions:** complete suggested offline activities and collect points.
- **Parent dashboard:** view recorded moods, recent activity, missions, and available alerts.

## Current scope

Luca is an **early prototype** for exploring the experience, not a production service. It does not have account authentication or separate family profiles. The parent view is accessible without a login. Screen-time limits, content controls, and parent notification settings are not active; the dashboard marks them as coming soon.

Messages and mood check-ins may be sensitive. The app can store prototype data in browser local storage or in a configured Supabase project; the current data model does not isolate individual families. Do not enter real personal or sensitive information in a shared demo. Alert detection is experimental and can miss or misclassify concerns; it is not a substitute for a trusted adult, professional support, or emergency services.

## Built with

- [Next.js](https://nextjs.org/) and React with TypeScript
- [Tailwind CSS](https://tailwindcss.com/) and Lucide icons
- [Groq](https://groq.com/) for conversational responses
- [Supabase](https://supabase.com/) or browser local storage for prototype data

## Getting started

**Requirements:** Node.js 22 and npm.

```bash
git clone https://github.com/arsalanbuilds/luca-app.git
cd luca-app
npm ci
```

Copy the example configuration to `.env.local` and fill in the services you want to use:

```bash
cp .env.example .env.local
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env.local` instead of `cp`. Open [http://localhost:3000](http://localhost:3000).

| Variable | Purpose |
| --- | --- |
| `GROQ_API_KEY` | Server-side Groq key. Without it, Luca uses simple fallback replies. |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional Supabase publishable/anonymous key. |

Without both Supabase variables, Luca uses browser local storage. Using Supabase requires compatible `moods`, `messages`, `missions`, `score`, and `alerts` tables and appropriate access policies. A database schema is not yet included in this repository, so configuring the variables alone does not provision storage. Never put a service-role key in a `NEXT_PUBLIC_` variable or commit secrets.

## Checks

```bash
npm run lint
npm test
npm run build
```

The formatting tests check that generated responses lose unwanted presentation markers while retaining mathematical symbols.

## Project structure

`src/app` contains the welcome page, child experience, parent dashboard, and API routes. `src/lib` contains prompts, response formatting, storage, and alert logic. The mascot and other visual assets live in `public`.
