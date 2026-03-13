"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import dynamic from "next/dynamic";
import type p5 from "p5";

// Dynamic import to avoid SSR issues
const ReactP5Wrapper = dynamic(
  () => import("react-p5-wrapper").then((mod) => mod.ReactP5Wrapper),
  { ssr: false }
);

interface Particle {
  x: number;
  y: number;
  originalX: number;
  originalY: number;
  color: p5.Color;
  originalColor: p5.Color;
  size: number;
}

export function LinkedInParticles() {
  const { theme, resolvedTheme } = useTheme();
  const [currentTheme, setCurrentTheme] = useState<string>("dark");

  useEffect(() => {
    // Use resolvedTheme to get the actual theme (handles system preference)
    const actualTheme = resolvedTheme || theme || "dark";
    setCurrentTheme(actualTheme);
  }, [theme, resolvedTheme]);

  const sketch = (p: p5) => {
    let particles: Particle[] = [];
    let img: p5.Image | null = null;
    let isDarkMode = true;
    let cursorPulse = 0;
    let canvasEl: HTMLCanvasElement | null = null;
    let hoveredTextEl: HTMLElement | null = null;
    let hoveredTextOriginalColor: string | null = null;

    p.preload = () => {
      img = p.loadImage("/linkedIn.png");
    };

    // Function to adjust color based on theme
    const adjustColorForTheme = (color: p5.Color, darkMode: boolean): p5.Color => {
      if (darkMode) {
        return color; // Use original color in dark mode
      } else {
        // Invert colors for light mode to ensure visibility
        const r = 255 - p.red(color);
        const g = 255 - p.green(color);
        const b = 255 - p.blue(color);
        const a = p.alpha(color);
        return p.color(r, g, b, a);
      }
    };

    const getTextElementUnderPoint = (pageX: number, pageY: number): HTMLElement | null => {
      if (typeof document === "undefined") return null;
      const elements = document.elementsFromPoint(pageX, pageY);
      for (const el of elements) {
        if (el instanceof HTMLCanvasElement) continue;
        if (el.id === "p5-container") continue;
        const text = el.textContent?.trim();
        if (!text) continue;
        const style = window.getComputedStyle(el);
        if (style.visibility === "hidden" || style.display === "none" || style.opacity === "0") {
          continue;
        }
        return el as HTMLElement;
      }
      return null;
    };

    const applyHoverTextColor = (nextEl: HTMLElement | null) => {
      if (hoveredTextEl && hoveredTextEl !== nextEl) {
        hoveredTextEl.style.color = hoveredTextOriginalColor ?? "";
        hoveredTextEl = null;
        hoveredTextOriginalColor = null;
      }

      if (nextEl && nextEl !== hoveredTextEl) {
        const computed = window.getComputedStyle(nextEl).color;
        const matches = computed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (matches) {
          const r = 255 - Number(matches[1]);
          const g = 255 - Number(matches[2]);
          const b = 255 - Number(matches[3]);
          hoveredTextOriginalColor = nextEl.style.color;
          nextEl.style.color = `rgb(${r}, ${g}, ${b})`;
          hoveredTextEl = nextEl;
        }
      }

      if (!nextEl && hoveredTextEl) {
        hoveredTextEl.style.color = hoveredTextOriginalColor ?? "";
        hoveredTextEl = null;
        hoveredTextOriginalColor = null;
      }
    };

    // Function to recreate particles with current theme
    const createParticles = () => {
      if (!img) return;

      const canvasContainer = document.getElementById("p5-container");
      if (!canvasContainer) return;

      const width = canvasContainer.offsetWidth || 256;
      const height = canvasContainer.offsetHeight || 256;

      // Check current theme
      const htmlElement = document.documentElement;
      isDarkMode = !htmlElement.classList.contains("light");

      const imgAspect = img.width / img.height;
      const containerAspect = width / height;

      let displayWidth, displayHeight;
      if (imgAspect > containerAspect) {
        displayWidth = width;
        displayHeight = width / imgAspect;
      } else {
        displayHeight = height;
        displayWidth = height * imgAspect;
      }

      // Create particle grid
      const step = 5; // Sample every 5 pixels
      particles = [];

      for (let i = 0; i < img.width; i += step) {
        for (let j = 0; j < img.height; j += step) {
          const pixelColor = img.get(i, j);
          const alpha = p.alpha(pixelColor);

          // Only create particles for non-transparent pixels
          if (alpha > 0) {
            // Map image coordinates to canvas coordinates (centered)
            const x = (width - displayWidth) / 2 + i;
            const y = (height - displayHeight) / 2 + j;

            const originalColor = pixelColor;
            const adjustedColor = adjustColorForTheme(originalColor, isDarkMode);

            particles.push({
              x,
              y,
              originalX: x,
              originalY: y,
              color: adjustedColor,
              originalColor: originalColor,
              size: 2,
            });
          }
        }
      }
    };

    p.setup = () => {
      // Get the canvas container dimensions
      const canvasContainer = document.getElementById("p5-container");
      if (!canvasContainer) return;

      const width = canvasContainer.offsetWidth || 256;
      const height = canvasContainer.offsetHeight || 256;

      const canvas = p.createCanvas(width, height);
      canvas.parent("p5-container");
      canvasEl = canvas.elt as HTMLCanvasElement;
      p.pixelDensity(1);
      p.ellipseMode(p.CENTER); // Explicitly set ellipse mode to CENTER

      if (img) {
        // Resize image to fit container while maintaining aspect ratio
        const imgAspect = img.width / img.height;
        const containerAspect = width / height;

        let displayWidth, displayHeight;
        if (imgAspect > containerAspect) {
          displayWidth = width;
          displayHeight = width / imgAspect;
        } else {
          displayHeight = height;
          displayWidth = height * imgAspect;
        }

        img.resize(displayWidth, displayHeight);
        createParticles();
      }
    };

    p.draw = () => {
      p.clear();
      p.background(0, 0, 0, 0); // Transparent background

      // Check if theme changed and update colors
      const htmlElement = document.documentElement;
      const currentIsDarkMode = !htmlElement.classList.contains("light");
      if (currentIsDarkMode !== isDarkMode && particles.length > 0) {
        isDarkMode = currentIsDarkMode;
        particles.forEach((particle) => {
          particle.color = adjustColorForTheme(particle.originalColor, isDarkMode);
        });
      }

      const mouseX = p.mouseX;
      const mouseY = p.mouseY;
      const hasMouse = mouseX >= 0 && mouseY >= 0 && mouseX <= p.width && mouseY <= p.height;
      let isHoveringText = false;

      if (hasMouse && canvasEl) {
        const rect = canvasEl.getBoundingClientRect();
        const pageX = rect.left + mouseX;
        const pageY = rect.top + mouseY;
        const textEl = getTextElementUnderPoint(pageX, pageY);
        isHoveringText = Boolean(textEl);
        applyHoverTextColor(textEl);
      } else {
        applyHoverTextColor(null);
      }

      particles.forEach((particle) => {
        // Calculate distance from mouse
        const dx = mouseX - particle.x;
        const dy = mouseY - particle.y;
        const distance = p.sqrt(dx * dx + dy * dy);
        const maxDistance = 10; // Even smaller interaction radius

        // Interactive effect: particles move away from mouse
        if (distance < maxDistance) {
          const force = (maxDistance - distance) / maxDistance;
          const angle = p.atan2(dy, dx);
          const moveX = p.cos(angle) * force * 2; // Even smaller movement
          const moveY = p.sin(angle) * force * 2; // Even smaller movement

          particle.x = particle.originalX + moveX;
          particle.y = particle.originalY + moveY;
        } else {
          // Return to original position
          particle.x = p.lerp(particle.x, particle.originalX, 0.1);
          particle.y = p.lerp(particle.y, particle.originalY, 0.1);
        }

        // Draw particle
        p.fill(particle.color);
        p.noStroke();
        p.ellipse(particle.x, particle.y, particle.size, particle.size);
      });

      // Draw animated cursor indicator
      if (hasMouse) {
        cursorPulse += 0.1;
        const pulseSize = 8 + p.sin(cursorPulse) * 3; // Pulsing size between 5 and 11
        
        // Center coordinates for both circles - use exact same point
        const centerX = mouseX;
        const centerY = mouseY;
        
        p.push(); // Save drawing state
        p.ellipseMode(p.CENTER); // Ensure CENTER mode
        
        // Outer ring (pulsing) - centered at mouse position
        p.noFill();
        p.stroke(isDarkMode ? 255 : 0, 150); // Semi-transparent white/black based on theme
        p.strokeWeight(1.5);
        p.ellipse(centerX, centerY, pulseSize * 2, pulseSize * 2);

        // Inner fill when hovering text
        if (isHoveringText) {
          const inverted = isDarkMode ? 0 : 255;
          p.noStroke();
          p.fill(inverted, 120);
          p.ellipse(centerX, centerY, pulseSize * 1.6, pulseSize * 1.6);
        }
        
        // Inner dot (small ball) - centered at the exact same position as the outer ring
        p.noStroke();
        const dotColor = isHoveringText ? (isDarkMode ? 0 : 255) : (isDarkMode ? 255 : 0);
        p.fill(dotColor, 200); // More opaque inner dot
        p.ellipse(centerX, centerY, 3, 3);
        
        p.pop(); // Restore drawing state
      }
    };

    p.windowResized = () => {
      const canvasContainer = document.getElementById("p5-container");
      if (!canvasContainer) return;

      const width = canvasContainer.offsetWidth || 256;
      const height = canvasContainer.offsetHeight || 256;

      p.resizeCanvas(width, height);

      // Recreate particles on resize
      if (img) {
        const imgAspect = img.width / img.height;
        const containerAspect = width / height;

        let displayWidth, displayHeight;
        if (imgAspect > containerAspect) {
          displayWidth = width;
          displayHeight = width / imgAspect;
        } else {
          displayHeight = height;
          displayWidth = height * imgAspect;
        }

        img.resize(displayWidth, displayHeight);
        createParticles();
      }
    };
  };

  return (
    <div id="p5-container" className="w-full h-full bg-transparent">
      <ReactP5Wrapper sketch={sketch} />
    </div>
  );
}

