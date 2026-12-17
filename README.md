# Lucas Anjo: portfolio website

My personal portfolio, with an AI assistant that answers questions about my work.

**Live:** https://my-website-rho-two-34.vercel.app

![Portfolio home page](docs/portfolio.jpg)

## Features

- **AI chat assistant.** Visitors can ask about my experience, projects and skills. A Next.js API route calls OpenRouter with a bio file as context. It tries several models in order, so one model that is retired or rate-limited doesn't break the chat. It's also rate-limited per visitor.
- **Sign in with LinkedIn.** OpenID Connect, with a signed session cookie, so the assistant can greet visitors by name.
- **Three languages.** English, Portuguese and French via `next-intl`, and the assistant replies in the visitor's language.
- **Animated hero.** A particle canvas with scroll-driven motion, plus light and dark themes.
- **Contact form** with validation (`react-hook-form` + `zod`), and a downloadable CV.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS · shadcn/ui (Radix) · Motion · next-intl · OpenRouter · Vercel

## Run locally

```sh
cd minimalist-portfolio-website
cp .env.example .env.local   # fill in OPENROUTER_API_KEY and, optionally, the LinkedIn keys
npm install
npm run dev
```

Then open http://localhost:3000.

## Project layout

```
minimalist-portfolio-website/
  app/[locale]/       pages, one route tree per language
  app/api/chat/       AI assistant endpoint (OpenRouter)
  app/api/linkedin/   LinkedIn OpenID Connect sign-in
  components/         page sections (hero, experience, skills, prizes, contact) and UI
  data/about_me.md    the bio the assistant answers from
  i18n/               translations (en, pt, fr)
```
