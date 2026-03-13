"use client";

import { motion, useInView, AnimatePresence } from "framer-motion";
import { useRef, useState } from "react";
import { ExternalLink, Github, Layers } from "lucide-react";

const categories = ["All", "Web Apps", "Blockchain", "AI"] as const;
type Category = (typeof categories)[number];

const projects = [
  {
    id: 1,
    title: "AI Content Studio",
    description:
      "A comprehensive AI-powered content creation platform featuring text generation, image creation, and SEO optimization. Built with GPT-4 integration and custom fine-tuned models.",
    image: "/projects/ai-studio.jpg",
    category: "AI",
    technologies: ["React", "TypeScript", "Python", "OpenAI", "FastAPI"],
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    featured: true,
  },
  {
    id: 2,
    title: "DeFi Yield Aggregator",
    description:
      "Decentralized finance protocol that automatically optimizes yield farming strategies across multiple chains. Handles $50M+ in TVL with smart contract security audits.",
    image: "/projects/defi-yield.jpg",
    category: "Blockchain",
    technologies: ["Solidity", "Web3.js", "React", "The Graph", "Hardhat"],
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    featured: true,
  },
  {
    id: 3,
    title: "E-Commerce Platform",
    description:
      "Full-featured e-commerce solution with real-time inventory, payment processing, and analytics dashboard. Serves 10K+ daily active users with 99.9% uptime.",
    image: "/projects/ecommerce.jpg",
    category: "Web Apps",
    technologies: ["Next.js", "Prisma", "Stripe", "PostgreSQL", "Redis"],
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    featured: false,
  },
  {
    id: 4,
    title: "NFT Marketplace",
    description:
      "Multi-chain NFT marketplace supporting Ethereum and Polygon. Features lazy minting, royalty distribution, and social features for creators.",
    image: "/projects/nft-market.jpg",
    category: "Blockchain",
    technologies: ["Solidity", "IPFS", "React", "ethers.js", "Node.js"],
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    featured: false,
  },
  {
    id: 5,
    title: "Smart Meeting Assistant",
    description:
      "AI-powered meeting transcription and summarization tool with action item extraction, sentiment analysis, and calendar integration.",
    image: "/projects/meeting-ai.jpg",
    category: "AI",
    technologies: ["Python", "Whisper", "GPT-4", "FastAPI", "React"],
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    featured: false,
  },
  {
    id: 6,
    title: "Task Management Suite",
    description:
      "Collaborative project management platform with real-time updates, Kanban boards, time tracking, and team analytics.",
    image: "/projects/task-manager.jpg",
    category: "Web Apps",
    technologies: ["React", "TypeScript", "Node.js", "Socket.io", "MongoDB"],
    liveUrl: "https://example.com",
    githubUrl: "https://github.com",
    featured: false,
  },
];

export function ProjectsSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-100px" });
  const [activeCategory, setActiveCategory] = useState<Category>("All");

  const filteredProjects =
    activeCategory === "All"
      ? projects
      : projects.filter((p) => p.category === activeCategory);

  return (
    <section
      id="projects"
      ref={containerRef}
      className="section-snap relative min-h-screen overflow-hidden px-4 py-20"
    >
      {/* Background elements */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/3 top-0 h-[500px] w-[500px] -translate-y-1/2 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute bottom-0 right-1/3 h-[400px] w-[400px] translate-y-1/2 rounded-full bg-accent/5 blur-3xl" />
      </div>

      <div className="container relative z-10 mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="mb-12 text-center"
        >
          <span className="mb-4 inline-block text-sm font-medium uppercase tracking-wider text-primary">
            Portfolio
          </span>
          <h2 className="text-balance text-4xl font-bold tracking-tight md:text-5xl">
            Featured <span className="gradient-text">Projects</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            A selection of projects that showcase my expertise in web
            development, blockchain, and AI
          </p>
        </motion.div>

        {/* Category filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mb-12 flex flex-wrap justify-center gap-3"
        >
          {categories.map((category) => (
            <motion.button
              key={category}
              onClick={() => setActiveCategory(category)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`rounded-full px-6 py-2 text-sm font-medium transition-all ${
                activeCategory === category
                  ? "glow bg-primary text-primary-foreground"
                  : "glass text-muted-foreground hover:text-foreground"
              }`}
            >
              {category}
            </motion.button>
          ))}
        </motion.div>

        {/* Projects grid - Bento style */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {filteredProjects.map((project, index) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                whileHover={{ y: -10 }}
                className={`glass-card group relative overflow-hidden rounded-2xl ${
                  project.featured ? "lg:col-span-2 lg:row-span-1" : ""
                }`}
              >
                {/* Project image placeholder with gradient */}
                <div className="relative h-48 overflow-hidden bg-gradient-to-br from-primary/20 via-accent/10 to-secondary lg:h-56">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Layers className="h-16 w-16 text-primary/30" />
                  </div>
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-t from-card to-transparent"
                    initial={{ opacity: 0.6 }}
                    whileHover={{ opacity: 0.8 }}
                  />

                  {/* Hover overlay */}
                  <motion.div
                    className="absolute inset-0 flex items-center justify-center gap-4 bg-background/80 backdrop-blur-sm"
                    initial={{ opacity: 0 }}
                    whileHover={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <motion.a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      <ExternalLink className="h-5 w-5" />
                    </motion.a>
                    <motion.a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      className="glass flex h-12 w-12 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary"
                    >
                      <Github className="h-5 w-5" />
                    </motion.a>
                  </motion.div>

                  {/* Category badge */}
                  <span className="absolute right-4 top-4 glass rounded-full px-3 py-1 text-xs font-medium text-foreground">
                    {project.category}
                  </span>
                </div>

                {/* Content */}
                <div className="p-6">
                  <h3 className="mb-2 text-xl font-bold text-foreground transition-colors group-hover:text-primary">
                    {project.title}
                  </h3>
                  <p className="mb-4 line-clamp-2 text-sm text-muted-foreground">
                    {project.description}
                  </p>

                  {/* Technologies */}
                  <div className="flex flex-wrap gap-2">
                    {project.technologies.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
                      >
                        {tech}
                      </span>
                    ))}
                    {project.technologies.length > 4 && (
                      <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
                        +{project.technologies.length - 4}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>

        {/* View all button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mt-12 text-center"
        >
          <motion.a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="inline-flex items-center gap-2 text-muted-foreground transition-colors hover:text-primary"
          >
            <Github className="h-5 w-5" />
            View more on GitHub
          </motion.a>
        </motion.div>
      </div>
    </section>
  );
}
