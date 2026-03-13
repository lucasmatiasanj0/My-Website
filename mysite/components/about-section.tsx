"use client";

import { motion, useInView, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { Code2, Database, Sparkles, Zap } from "lucide-react";

const highlights = [
  {
    icon: Code2,
    title: "Frontend",
    description: "React, TypeScript, Next.js, Tailwind CSS",
    color: "from-primary to-accent",
  },
  {
    icon: Database,
    title: "Backend",
    description: "Python, Django, Node.js, PostgreSQL",
    color: "from-accent to-primary",
  },
  {
    icon: Sparkles,
    title: "AI & ML",
    description: "TensorFlow, PyTorch, LLM Integration",
    color: "from-primary/80 to-accent/80",
  },
  {
    icon: Zap,
    title: "Blockchain",
    description: "Solidity, Web3.js, Smart Contracts",
    color: "from-accent/80 to-primary/80",
  },
];

export function AboutSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-100px" });
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const backgroundY = useTransform(scrollYProgress, [0, 1], [100, -100]);

  return (
    <section
      id="about"
      ref={containerRef}
      className="section-snap relative flex min-h-screen items-center overflow-hidden px-4 py-20"
    >
      {/* Parallax background elements */}
      <motion.div
        style={{ y: backgroundY }}
        className="pointer-events-none absolute inset-0"
      >
        <div className="absolute right-0 top-0 h-[500px] w-[500px] -translate-y-1/2 translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-[400px] w-[400px] -translate-x-1/2 translate-y-1/2 rounded-full bg-accent/5 blur-3xl" />
      </motion.div>

      <div className="container relative z-10 mx-auto max-w-6xl">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          {/* Left column - Text content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8 }}
          >
            <motion.span
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6 }}
              className="mb-4 inline-block text-sm font-medium uppercase tracking-wider text-primary"
            >
              About Me
            </motion.span>

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="mb-6 text-balance text-4xl font-bold tracking-tight md:text-5xl"
            >
              Building the{" "}
              <span className="gradient-text">future of web</span>
            </motion.h2>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="space-y-4 text-lg leading-relaxed text-muted-foreground"
            >
              <p>
                I&apos;m a passionate full-stack developer with over 5 years of
                experience crafting exceptional digital experiences. My journey
                began with curiosity about how websites work, which evolved into
                a deep love for building scalable applications.
              </p>
              <p>
                Currently, I specialize in{" "}
                <span className="font-medium text-foreground">React</span> and{" "}
                <span className="font-medium text-foreground">TypeScript</span>{" "}
                on the frontend, paired with{" "}
                <span className="font-medium text-foreground">Python</span> and{" "}
                <span className="font-medium text-foreground">Django</span> on
                the backend. I&apos;m fascinated by the intersection of web
                development, blockchain technology, and artificial intelligence.
              </p>
              <p>
                When I&apos;m not coding, you&apos;ll find me exploring new
                technologies, contributing to open-source projects, or sharing
                knowledge through technical writing and mentorship.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="mt-8 flex flex-wrap gap-4"
            >
              <motion.a
                href="/resume.pdf"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="glass rounded-full px-6 py-2 text-sm font-medium transition-all hover:bg-secondary"
              >
                Download Resume
              </motion.a>
              <motion.a
                href="#experience"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="rounded-full px-6 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                View Experience →
              </motion.a>
            </motion.div>
          </motion.div>

          {/* Right column - Highlight cards */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="grid grid-cols-2 gap-4"
          >
            {highlights.map((item, index) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 30 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.6, delay: 0.3 + index * 0.1 }}
                whileHover={{ scale: 1.05, y: -5 }}
                className="glass-card group relative overflow-hidden rounded-2xl p-6"
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${item.color} opacity-0 transition-opacity duration-300 group-hover:opacity-10`}
                />
                <item.icon className="mb-4 h-8 w-8 text-primary transition-transform duration-300 group-hover:scale-110" />
                <h3 className="mb-2 text-lg font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
