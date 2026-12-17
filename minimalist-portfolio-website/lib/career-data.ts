/**
 * Lucas's career as small tables, built from data/about_me.md.
 * Used by the text-to-SQL playground. Dates are "YYYY-MM" strings so they compare correctly as text.
 */
export type Row = Record<string, string | number | null>;

export interface TableDef {
  columns: { name: string; type: "TEXT" | "INTEGER"; note?: string }[];
  rows: Row[];
}

export const CAREER_TABLES: Record<string, TableDef> = {
  jobs: {
    columns: [
      { name: "company", type: "TEXT" },
      { name: "role", type: "TEXT" },
      { name: "start", type: "TEXT", note: "YYYY-MM" },
      { name: "end", type: "TEXT", note: "YYYY-MM" },
      { name: "location", type: "TEXT" },
    ],
    rows: [
      { company: "Sumcap (pett.ai)", role: "Software Developer", start: "2024-07", end: "2026-04", location: "Remote, Portugal" },
      { company: "Sonae MC", role: "Master's Thesis Intern", start: "2024-11", end: "2025-08", location: "Porto, Portugal" },
      { company: "jeKnowledge", role: "Senior Software Developer (part-time)", start: "2023-06", end: "2024-09", location: "Coimbra, Portugal" },
      { company: "Sapient Studio", role: "Founding Engineer", start: "2024-01", end: "2024-05", location: "Remote" },
      { company: "Subvisual", role: "Blockchain Engineer Apprentice", start: "2022-07", end: "2023-09", location: "Remote" },
    ],
  },
  projects: {
    columns: [
      { name: "name", type: "TEXT" },
      { name: "year", type: "INTEGER" },
      { name: "description", type: "TEXT" },
      { name: "stack", type: "TEXT", note: "comma-separated" },
    ],
    rows: [
      { name: "Enterprise architecture chatbot", year: 2025, description: "GPT-4o assistant for Sonae MC combining RAG and text-to-SQL", stack: "Python, Django REST Framework, React, TypeScript, Azure OpenAI, RAG, ChromaDB, text-to-SQL" },
      { name: "Casino games", year: 2025, description: "Plinko, rocket crash and fortune wheel games at Sumcap, frontend to odds model", stack: "React, TypeScript, Bun, Hono, PostgreSQL" },
      { name: "Transaction processing rebuild", year: 2025, description: "Safe concurrent transactions and a Redis caching layer at Sumcap", stack: "TypeScript, Prisma, PostgreSQL, Redis, Google Cloud" },
      { name: "RTX-1000", year: 2026, description: "Low-latency remix-effects station for DJs, standalone app and VST3", stack: "C++, JUCE" },
      { name: "Portfolio website", year: 2026, description: "This site, with an AI assistant in three languages", stack: "Next.js, React, TypeScript, Tailwind CSS, OpenRouter" },
      { name: "Safecaring patient monitoring", year: 2024, description: "Real-time pose estimation from camera feeds to support fall prevention", stack: "Python, JavaScript, TensorFlow, WebSockets" },
      { name: "CheckMate", year: 2024, description: "Browser extension that checks the facts on a page against trusted sources", stack: "JavaScript, AI" },
      { name: "Radiology clinic website", year: 2024, description: "Full-stack clinic website, in production", stack: "Django, React, TypeScript" },
      { name: "Merchandise marketplace", year: 2023, description: "E-commerce marketplace for jeKnowledge merchandise", stack: "Django, React, TypeScript" },
      { name: "Investment bots", year: 2023, description: "Decentralised bots for automated trading strategies", stack: "Solidity, React" },
      { name: "Swap3", year: 2022, description: "Browser extension to pay with any token through NEAR in one transaction", stack: "NEAR, JavaScript" },
    ],
  },
  skills: {
    columns: [
      { name: "name", type: "TEXT" },
      { name: "category", type: "TEXT", note: "language | backend | frontend | cloud | ai | spoken" },
    ],
    rows: [
      ...["Python", "TypeScript", "JavaScript", "SQL", "Java", "C/C++", "Solidity"].map((name) => ({ name, category: "language" })),
      ...["PostgreSQL", "Redis", "Prisma", "Bun", "Node.js", "Elysia", "Hono", "Fastify", "Django REST Framework"].map((name) => ({ name, category: "backend" })),
      ...["React", "Next.js", "Vite"].map((name) => ({ name, category: "frontend" })),
      ...["Google Cloud", "Azure AI Foundry", "Docker", "Git"].map((name) => ({ name, category: "cloud" })),
      ...["RAG", "text-to-SQL", "ChromaDB", "LangChain", "TensorFlow"].map((name) => ({ name, category: "ai" })),
      ...["Portuguese", "English", "French"].map((name) => ({ name, category: "spoken" })),
    ],
  },
  awards: {
    columns: [
      { name: "event", type: "TEXT" },
      { name: "year", type: "INTEGER" },
      { name: "result", type: "TEXT" },
      { name: "project", type: "TEXT" },
    ],
    rows: [
      { event: "Activate x Wormhole Miami", year: 2022, result: "Best Project on NEAR", project: "Swap3" },
      { event: "Activate x Wormhole Miami", year: 2022, result: "2nd Best DeFi Project", project: "Swap3" },
      { event: "Shift APPens", year: 2024, result: "2nd place", project: "CheckMate" },
    ],
  },
};

/** The schema as CREATE TABLE statements, for the model prompt and the schema panel. */
export function schemaText(): string {
  return Object.entries(CAREER_TABLES)
    .map(
      ([table, def]) =>
        `CREATE TABLE ${table} (\n${def.columns
          .map((c, i) => {
            const comma = i < def.columns.length - 1 ? "," : "";
            return `  ${c.name} ${c.type}${comma}${c.note ? `  -- ${c.note}` : ""}`;
          })
          .join("\n")}\n);`,
    )
    .join("\n\n");
}
