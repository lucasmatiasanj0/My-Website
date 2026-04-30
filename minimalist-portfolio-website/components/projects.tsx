"use client";

import { useRef, useState } from "react";
import { useInView } from "@/hooks/use-in-view";
import { ArrowUpRight, Github } from "lucide-react";
import Image from "next/image";
import { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n";

const projects = [
  {
    title: "Enterprise Architecture Chatbot",
    description:
      "AI-powered chatbot MVP answering enterprise architecture questions about applications, infrastructure, and IT assets.",
    image: "/projects/project-1.jpg",
    technologies: ["AI", "NLP", "Enterprise Architecture"],
    liveUrl: "#",
    githubUrl: "#",
  },
  {
    title: "Decentralized Investment Bots",
    description:
      "Solidity and React-based bots enabling automated trading strategies on blockchain markets.",
    image: "/projects/project-2.jpg",
    technologies: ["Solidity", "React", "Blockchain", "DeFi"],
    liveUrl: "#",
    githubUrl: "#",
  },
  {
    title: "NEAR DeFi Hackathon Winner",
    description:
      "Best DeFi project and first place for best use case on NEAR at Activate x Wormhole Miami.",
    image: "/projects/project-3.jpg",
    technologies: ["DeFi", "NEAR", "Hackathon"],
    liveUrl: "#",
    githubUrl: "#",
  },
  {
    title: "SingleStore Integration App",
    description:
      "Best Integration with SingleStore DB and third overall at the Shift Appens hackathon.",
    image: "/projects/project-4.jpg",
    technologies: ["SingleStore", "Databases", "Full-Stack"],
    liveUrl: "#",
    githubUrl: "#",
  },
];

function ProjectCard({
  project,
  index,
  isInView,
  locale,
}: {
  project: (typeof projects)[0];
  index: number;
  isInView: boolean;
  locale: Locale;
}) {
  const { t } = getTranslations(locale);
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className={`group relative overflow-hidden rounded-xl border border-border bg-card transition-all duration-500 ease-out hover:border-muted-foreground/30 ${
        isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
      }`}
      style={{ transitionDelay: `${index * 100}ms` }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image */}
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image
          src={project.image || "/placeholder.svg"}
          alt={project.title}
          fill
          className={`object-cover transition-all duration-700 ${
            isHovered ? "scale-105 brightness-50" : "scale-100 brightness-100 dark:brightness-75"
          }`}
        />
        {/* Hover overlay with links */}
        <div
          className={`absolute inset-0 flex items-center justify-center gap-3 transition-opacity duration-300 ${
            isHovered ? "opacity-100" : "opacity-0"
          }`}
        >
          <a
            href={project.liveUrl}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-background transition-all hover:scale-110 hover:bg-zinc-100 hover:text-zinc-950 dark:hover:bg-zinc-100 dark:hover:text-zinc-950"
            aria-label={t("projects.viewLive", { title: project.title })}
          >
            <ArrowUpRight size={16} />
          </a>
          <a
            href={project.githubUrl}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-foreground/40 bg-background/20 text-foreground backdrop-blur-sm transition-transform hover:scale-110"
            aria-label={t("projects.viewGithub", { title: project.title })}
          >
            <Github size={16} />
          </a>
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">{project.title}</h3>
          <ArrowUpRight
            size={14}
            className="mt-0.5 shrink-0 text-muted-foreground transition-all duration-300 group-hover:text-foreground group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </div>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          {project.description}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {project.technologies.map((tech) => (
            <span
              key={tech}
              className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Projects({ locale }: { locale: Locale }) {
  const { t } = getTranslations(locale);
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { threshold: 0.05 });

  return (
    <section id="projects" className="py-32 px-6">
      <div ref={ref} className="mx-auto max-w-4xl">
        {/* Section label */}
        <div
          className={`flex items-center gap-3 mb-10 transition-all duration-700 ease-out ${
            isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
          }`}
        >
          <div className="h-px flex-1 max-w-[40px] bg-border" />
          <span className="text-xs font-medium tracking-[0.2em] uppercase text-muted-foreground">
            {t("projects.title")}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {projects.map((project, idx) => (
            <ProjectCard
              key={project.title}
              project={project}
              index={idx}
              isInView={isInView}
              locale={locale}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
