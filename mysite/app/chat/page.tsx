"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Send,
  ArrowLeft,
  Bot,
  User,
  Sparkles,
  MessageCircle,
} from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const suggestedQuestions = [
  "What technologies do you specialize in?",
  "Tell me about your experience",
  "What kind of projects have you worked on?",
  "What are you passionate about?",
];

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Initialize welcome message on client side to avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content:
          "Hey there! 👋 I'm an AI assistant that knows all about this portfolio. Ask me anything about skills, experience, projects, or just have a casual chat to get to know the person behind this portfolio better!",
        timestamp: new Date(),
      },
    ]);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    // Simulate AI response (replace with actual API call)
    setTimeout(() => {
      const responses: Record<string, string> = {
        default:
          "That's a great question! I'm constantly learning and growing as a developer. Feel free to explore the portfolio sections to learn more about specific projects or experiences. Is there anything specific you'd like to know?",
        technologies:
          "I specialize in a modern tech stack including React, TypeScript, Next.js, Python, Django, and various AI/ML tools. I'm also experienced with blockchain development using Solidity and Web3.js. I believe in choosing the right tool for the job!",
        experience:
          "I have a diverse background spanning full-stack development, blockchain, and AI. I've worked at companies like TechVision Labs where I lead AI-powered SaaS development, and DeFi Protocol Inc. where I built smart contracts handling millions in TVL. Each role has taught me something valuable!",
        projects:
          "I've worked on some exciting projects! From AI content studios using GPT-4, to DeFi yield aggregators, NFT marketplaces, and enterprise e-commerce platforms. Each project pushed me to learn something new. Check out the Projects section for more details!",
        passionate:
          "I'm passionate about building technology that makes a real difference. Whether it's creating intuitive user experiences, solving complex problems with AI, or building decentralized systems, I love the challenge of turning ideas into reality. I also enjoy mentoring others and contributing to open source!",
      };

      const lowerInput = userMessage.content.toLowerCase();
      let response = responses.default;

      if (
        lowerInput.includes("technolog") ||
        lowerInput.includes("stack") ||
        lowerInput.includes("skill")
      ) {
        response = responses.technologies;
      } else if (
        lowerInput.includes("experience") ||
        lowerInput.includes("work") ||
        lowerInput.includes("job")
      ) {
        response = responses.experience;
      } else if (
        lowerInput.includes("project") ||
        lowerInput.includes("built") ||
        lowerInput.includes("portfolio")
      ) {
        response = responses.projects;
      } else if (
        lowerInput.includes("passion") ||
        lowerInput.includes("love") ||
        lowerInput.includes("enjoy") ||
        lowerInput.includes("interest")
      ) {
        response = responses.passionate;
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setIsLoading(false);
    }, 1000 + Math.random() * 1000);
  };

  const handleSuggestedQuestion = (question: string) => {
    setInput(question);
    inputRef.current?.focus();
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Background elements */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute left-1/4 top-1/4 h-[500px] w-[500px] rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 h-[400px] w-[400px] rounded-full bg-accent/5 blur-3xl" />
      </div>

      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass sticky top-0 z-50 border-b border-glass-border"
      >
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="font-medium">Back to Portfolio</span>
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="font-semibold text-foreground">Know Me Better</h1>
              <p className="text-xs text-muted-foreground">AI Chat Assistant</p>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Chat Container */}
      <div className="container relative z-10 mx-auto flex flex-1 flex-col px-4 py-6">
        {/* Messages */}
        <div className="flex-1 space-y-6 overflow-y-auto pb-4">
          <AnimatePresence initial={false}>
            {mounted && messages.map((message, index) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index === messages.length - 1 ? 0 : 0 }}
                className={`flex gap-4 ${
                  message.role === "user" ? "flex-row-reverse" : ""
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    message.role === "user"
                      ? "bg-primary"
                      : "bg-gradient-to-br from-primary/20 to-accent/20"
                  }`}
                >
                  {message.role === "user" ? (
                    <User className="h-5 w-5 text-primary-foreground" />
                  ) : (
                    <Bot className="h-5 w-5 text-primary" />
                  )}
                </div>
                <div
                  className={`glass-card max-w-[80%] rounded-2xl px-5 py-4 ${
                    message.role === "user"
                      ? "bg-primary/10 border-primary/20"
                      : ""
                  }`}
                >
                  <p className="text-foreground leading-relaxed">{message.content}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {message.timestamp.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Loading indicator */}
          {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-accent/20">
                <Bot className="h-5 w-5 text-primary" />
              </div>
              <div className="glass-card rounded-2xl px-5 py-4">
                <div className="flex items-center gap-2">
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                    className="h-2 w-2 rounded-full bg-primary"
                  />
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }}
                    className="h-2 w-2 rounded-full bg-primary"
                  />
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }}
                    className="h-2 w-2 rounded-full bg-primary"
                  />
                </div>
              </div>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Questions */}
        {messages.length <= 2 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mb-4"
          >
            <p className="mb-3 text-sm text-muted-foreground flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              Suggested questions
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((question) => (
                <motion.button
                  key={question}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSuggestedQuestion(question)}
                  className="glass rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {question}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Input Form */}
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit}
          className="glass-card flex items-end gap-3 rounded-2xl p-4"
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Ask me anything..."
            rows={1}
            className="flex-1 resize-none bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none"
            style={{ minHeight: "24px", maxHeight: "120px" }}
          />
          <motion.button
            type="submit"
            disabled={!input.trim() || isLoading}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-50"
          >
            <Send className="h-5 w-5" />
          </motion.button>
        </motion.form>
      </div>
    </div>
  );
}

