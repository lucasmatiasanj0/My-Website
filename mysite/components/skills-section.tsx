"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";

const skills = [
  { name: "React", level: 95, category: "Frontend" },
  { name: "TypeScript", level: 92, category: "Frontend" },
  { name: "Python", level: 88, category: "Backend" },
  { name: "Django", level: 85, category: "Backend" },
  { name: "Prisma", level: 80, category: "Backend" },
  { name: "Tailwind CSS", level: 95, category: "Frontend" },
  { name: "SQL", level: 85, category: "Backend" },
  { name: "Git", level: 90, category: "Tools" },
];

const skillIcons: Record<string, string> = {
  React: "⚛️",
  TypeScript: "📘",
  Python: "🐍",
  Django: "🎸",
  Prisma: "💎",
  "Tailwind CSS": "🎨",
  SQL: "🗃️",
  Git: "📦",
};

export function SkillsSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-100px" });

  return (
    <section
      id="skills"
      ref={containerRef}
      className="section-snap relative min-h-screen overflow-hidden px-4 py-20"
    >
      {/* Background elements */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute right-0 top-1/4 h-[400px] w-[400px] translate-x-1/2 rounded-full bg-accent/5 blur-3xl" />
        <div className="absolute bottom-1/4 left-0 h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />
      </div>

      <div className="container relative z-10 mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="mb-16 text-center"
        >
          <span className="mb-4 inline-block text-sm font-medium uppercase tracking-wider text-primary">
            Skills
          </span>
          <h2 className="text-balance text-4xl font-bold tracking-tight md:text-5xl">
            My <span className="gradient-text">Tech Stack</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            Technologies I work with daily to build exceptional digital
            experiences
          </p>
        </motion.div>

        {/* Bento grid layout */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {skills.map((skill, index) => (
            <motion.div
              key={skill.name}
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={isInView ? { opacity: 1, y: 0, scale: 1 } : {}}
              transition={{
                duration: 0.5,
                delay: index * 0.1,
                type: "spring",
                stiffness: 100,
              }}
              whileHover={{ scale: 1.05, y: -8 }}
              className={`glass-card group relative overflow-hidden rounded-2xl p-6 ${
                index === 0 || index === 5
                  ? "md:col-span-2 md:row-span-1"
                  : ""
              }`}
            >
              {/* Animated gradient background on hover */}
              <motion.div
                className="absolute inset-0 bg-gradient-to-br from-primary/10 to-accent/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                initial={false}
              />

              <div className="relative z-10">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-3xl">{skillIcons[skill.name]}</span>
                  <span className="glass rounded-full px-3 py-1 text-xs font-medium text-muted-foreground">
                    {skill.category}
                  </span>
                </div>

                <h3 className="mb-2 text-xl font-bold text-foreground">
                  {skill.name}
                </h3>

                {/* Progress bar */}
                <div className="mb-2 h-2 overflow-hidden rounded-full bg-secondary">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={isInView ? { width: `${skill.level}%` } : {}}
                    transition={{
                      duration: 1,
                      delay: index * 0.1 + 0.3,
                      ease: "easeOut",
                    }}
                    className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                  />
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Proficiency</span>
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={isInView ? { opacity: 1 } : {}}
                    transition={{ delay: index * 0.1 + 0.5 }}
                    className="font-mono font-semibold text-primary"
                  >
                    {skill.level}%
                  </motion.span>
                </div>
              </div>

              {/* Decorative elements */}
              <motion.div
                className="absolute -bottom-4 -right-4 h-24 w-24 rounded-full bg-primary/5"
                animate={{
                  scale: [1, 1.2, 1],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  repeatType: "reverse",
                }}
              />
            </motion.div>
          ))}
        </div>

        {/* Additional skills tags */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="mt-12 text-center"
        >
          <p className="mb-4 text-sm text-muted-foreground">
            Also experienced with
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {[
              "Next.js",
              "Node.js",
              "GraphQL",
              "Docker",
              "AWS",
              "Redis",
              "MongoDB",
              "Solidity",
              "TensorFlow",
              "Figma",
            ].map((tech, index) => (
              <motion.span
                key={tech}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={isInView ? { opacity: 1, scale: 1 } : {}}
                transition={{ duration: 0.3, delay: 0.9 + index * 0.05 }}
                whileHover={{ scale: 1.1 }}
                className="glass cursor-default rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {tech}
              </motion.span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
