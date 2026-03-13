"use client";

import { motion, useInView, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { Briefcase, Calendar, ExternalLink } from "lucide-react";

const experiences = [
  {
    title: "Senior Full Stack Developer",
    company: "TechVision Labs",
    location: "San Francisco, CA",
    period: "2023 - Present",
    description:
      "Leading development of AI-powered SaaS products, architecting scalable microservices, and mentoring junior developers. Implemented LLM integrations that improved user engagement by 40%.",
    technologies: ["React", "TypeScript", "Python", "OpenAI", "AWS"],
    type: "AI",
  },
  {
    title: "Blockchain Developer",
    company: "DeFi Protocol Inc.",
    location: "Remote",
    period: "2021 - 2023",
    description:
      "Built and deployed smart contracts for decentralized finance applications. Developed frontend interfaces for DeFi protocols handling $50M+ in TVL. Implemented security audits and gas optimizations.",
    technologies: ["Solidity", "Web3.js", "React", "Hardhat", "The Graph"],
    type: "Blockchain",
  },
  {
    title: "Full Stack Developer",
    company: "StartupXYZ",
    location: "New York, NY",
    period: "2019 - 2021",
    description:
      "Developed and maintained multiple web applications using Django and React. Led migration from monolithic architecture to microservices, reducing deployment time by 60%.",
    technologies: ["Django", "React", "PostgreSQL", "Docker", "Redis"],
    type: "Web Apps",
  },
  {
    title: "Frontend Developer",
    company: "Digital Agency Co.",
    location: "Boston, MA",
    period: "2018 - 2019",
    description:
      "Created responsive, accessible web interfaces for enterprise clients. Implemented design systems and component libraries that accelerated development across multiple projects.",
    technologies: ["React", "JavaScript", "SCSS", "Webpack", "Jest"],
    type: "Web Apps",
  },
];

export function ExperienceSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-100px" });
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const lineHeight = useTransform(scrollYProgress, [0.1, 0.9], ["0%", "100%"]);

  return (
    <section
      id="experience"
      ref={containerRef}
      className="section-snap relative min-h-screen overflow-hidden px-4 py-20"
    >
      {/* Background elements */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/4 top-1/4 h-[300px] w-[300px] rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 h-[400px] w-[400px] rounded-full bg-accent/5 blur-3xl" />
      </div>

      <div className="container relative z-10 mx-auto max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="mb-16 text-center"
        >
          <span className="mb-4 inline-block text-sm font-medium uppercase tracking-wider text-primary">
            Experience
          </span>
          <h2 className="text-balance text-4xl font-bold tracking-tight md:text-5xl">
            My <span className="gradient-text">Journey</span>
          </h2>
        </motion.div>

        <div className="relative">
          {/* Animated timeline line */}
          <div className="absolute left-0 top-0 hidden h-full w-px bg-border md:left-1/2 md:block md:-translate-x-1/2">
            <motion.div
              style={{ height: lineHeight }}
              className="w-full bg-gradient-to-b from-primary to-accent"
            />
          </div>

          {/* Timeline items */}
          <div className="space-y-12">
            {experiences.map((exp, index) => (
              <motion.div
                key={`${exp.company}-${exp.period}`}
                initial={{ opacity: 0, y: 50 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: index * 0.15 }}
                className={`relative flex flex-col md:flex-row ${
                  index % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse"
                }`}
              >
                {/* Timeline dot */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={isInView ? { scale: 1 } : {}}
                  transition={{ duration: 0.4, delay: index * 0.15 + 0.2 }}
                  className="absolute left-0 top-0 hidden h-4 w-4 rounded-full border-4 border-background bg-primary md:left-1/2 md:block md:-translate-x-1/2"
                />

                {/* Content card */}
                <div
                  className={`w-full md:w-[calc(50%-2rem)] ${
                    index % 2 === 0 ? "md:pr-8" : "md:pl-8"
                  }`}
                >
                  <motion.div
                    whileHover={{ scale: 1.02, y: -5 }}
                    className="glass-card group relative overflow-hidden rounded-2xl p-6"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                    <div className="relative z-10">
                      <div className="mb-4 flex items-start justify-between">
                        <div>
                          <h3 className="text-xl font-bold text-foreground">
                            {exp.title}
                          </h3>
                          <div className="mt-1 flex items-center gap-2 text-primary">
                            <Briefcase className="h-4 w-4" />
                            <span className="font-medium">{exp.company}</span>
                          </div>
                        </div>
                        <span className="glass rounded-full px-3 py-1 text-xs font-medium text-muted-foreground">
                          {exp.type}
                        </span>
                      </div>

                      <div className="mb-4 flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {exp.period}
                        </span>
                        <span>{exp.location}</span>
                      </div>

                      <p className="mb-4 text-muted-foreground">
                        {exp.description}
                      </p>

                      <div className="flex flex-wrap gap-2">
                        {exp.technologies.map((tech) => (
                          <span
                            key={tech}
                            className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Spacer for alternating layout */}
                <div className="hidden w-[calc(50%-2rem)] md:block" />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
