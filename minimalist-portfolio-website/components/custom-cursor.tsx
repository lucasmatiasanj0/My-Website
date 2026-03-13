"use client";

import { useEffect, useState, useRef } from "react";
import { useTheme } from "next-themes";

type CursorState = "default" | "hover" | "fast" | "slow";

export function CustomCursor() {
  const { resolvedTheme } = useTheme();
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(false);
  const [state, setState] = useState<CursorState>("default");
  const [speed, setSpeed] = useState(0);
  const [isEnabled, setIsEnabled] = useState(false);
  
  const cursorRef = useRef<HTMLDivElement>(null);
  const centerBallRef = useRef<HTMLDivElement>(null);
  const positionRef = useRef({ x: 0, y: 0 });
  const displayPositionRef = useRef({ x: 0, y: 0 });
  const ballPositionRef = useRef({ x: 0, y: 0 });
  const lastPositionRef = useRef({ x: -1, y: -1 });
  const lastTimeRef = useRef(Date.now());
  const lastMoveTimeRef = useRef(Date.now());
  const isHoveringRef = useRef(false);
  const animationFrameRef = useRef<number | null>(null);
  const stateRef = useRef<CursorState>("default");
  const currentSpeedRef = useRef(0);

  useEffect(() => {
    // Only enable on devices that support hover (not touch devices)
    const hasHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!hasHover) {
      return;
    }
    
    setIsEnabled(true);
    
    // Hide default cursor
    document.body.style.cursor = "none";
    
    // Track mouse position
    const handleMouseMove = (e: MouseEvent) => {
      const now = Date.now();
      const timeDelta = now - lastTimeRef.current;
      
      // Initialize position on first move
      if (lastPositionRef.current.x === -1) {
        lastPositionRef.current = { x: e.clientX, y: e.clientY };
        positionRef.current = { x: e.clientX, y: e.clientY };
        displayPositionRef.current = { x: e.clientX, y: e.clientY };
        ballPositionRef.current = { x: e.clientX, y: e.clientY };
        lastTimeRef.current = now;
        setIsVisible(true);
        return;
      }
      
      // Calculate speed (pixels per second)
      const dx = e.clientX - lastPositionRef.current.x;
      const dy = e.clientY - lastPositionRef.current.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const currentSpeed = timeDelta > 0 ? (distance / timeDelta) * 1000 : 0;
      
      setSpeed(currentSpeed);
      currentSpeedRef.current = currentSpeed;
      positionRef.current = { x: e.clientX, y: e.clientY };
      setPosition({ x: e.clientX, y: e.clientY });
      setIsVisible(true);
      lastMoveTimeRef.current = now; // Update last movement time
      
      lastPositionRef.current = { x: e.clientX, y: e.clientY };
      lastTimeRef.current = now;
      
      // Update cursor state based on speed (only if not in hover state)
      if (!isHoveringRef.current) {
        let newState: CursorState = "default";
        if (currentSpeed > 8) {
          newState = "fast";
        } else if (currentSpeed < 0.5) {
          newState = "slow";
        } else {
          newState = "default";
        }
        
        if (newState !== stateRef.current) {
          stateRef.current = newState;
          setState(newState);
        }
      }
    };

    // Track mouse leave
    const handleMouseLeave = () => {
      setIsVisible(false);
    };

    // Track mouse enter
    const handleMouseEnter = () => {
      setIsVisible(true);
    };

    // Track hover on interactive elements
    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const isInteractive = 
        target.tagName === "A" ||
        target.tagName === "BUTTON" ||
        target.closest("a") !== null ||
        target.closest("button") !== null ||
        target.getAttribute("role") === "button" ||
        target.style.cursor === "pointer" ||
        window.getComputedStyle(target).cursor === "pointer";
      
      if (isInteractive) {
        isHoveringRef.current = true;
        stateRef.current = "hover";
        setState("hover");
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const relatedTarget = e.relatedTarget as HTMLElement;
      
      // Only reset if we're not moving to another interactive element
      if (!relatedTarget || 
          (relatedTarget.tagName !== "A" && 
           relatedTarget.tagName !== "BUTTON" &&
           !relatedTarget.closest("a") &&
           !relatedTarget.closest("button"))) {
        isHoveringRef.current = false;
        stateRef.current = "default";
        setState("default");
      }
    };

    // Smooth animation loop with interpolation
    const animate = () => {
      if (cursorRef.current && centerBallRef.current) {
        // Calculate current scale based on state
        const currentState = stateRef.current;
        let currentScale = 1;
        switch (currentState) {
          case "fast":
            currentScale = 1.3;
            break;
          case "slow":
            currentScale = 0.8;
            break;
          case "hover":
            currentScale = 1.4;
            break;
          default:
            currentScale = 1;
        }
        
        // Smooth interpolation for cursor position (ring follows mouse slowly)
        const ringLerp = 0.25; // Slow interpolation for smooth ring movement
        displayPositionRef.current.x += (positionRef.current.x - displayPositionRef.current.x) * ringLerp;
        displayPositionRef.current.y += (positionRef.current.y - displayPositionRef.current.y) * ringLerp;
        
        // Position container centered on mouse (ring is around mouse, mouse is at center)
        cursorRef.current.style.transform = `translate(${displayPositionRef.current.x}px, ${displayPositionRef.current.y}px) translate(-50%, -50%)`;
        
        // Center ball follows mouse quickly, but returns to center when mouse stops
        const now = Date.now();
        const timeSinceLastMove = now - lastMoveTimeRef.current;
        const mouseStopped = timeSinceLastMove > 100; // Consider mouse stopped after 100ms of no movement
        
        const ballLerp = 0.5; // Fast interpolation for responsive ball
        
        if (!mouseStopped) {
          // Mouse is moving - ball follows mouse quickly
          ballPositionRef.current.x += (positionRef.current.x - ballPositionRef.current.x) * ballLerp;
          ballPositionRef.current.y += (positionRef.current.y - ballPositionRef.current.y) * ballLerp;
        } else {
          // Mouse stopped - ball returns to center of ring
          const returnLerp = 0.2; // Smooth return to center
          ballPositionRef.current.x += (displayPositionRef.current.x - ballPositionRef.current.x) * returnLerp;
          ballPositionRef.current.y += (displayPositionRef.current.y - ballPositionRef.current.y) * returnLerp;
        }
        
        // Calculate offset from ring center (container center) to ball position
        const offsetX = ballPositionRef.current.x - displayPositionRef.current.x;
        const offsetY = ballPositionRef.current.y - displayPositionRef.current.y;
        
        // Position the center ball relative to the container center
        centerBallRef.current.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) scale(${currentScale})`;
      }
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    // Add event listeners
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("mouseenter", handleMouseEnter);
    document.addEventListener("mouseover", handleMouseOver);
    document.addEventListener("mouseout", handleMouseOut);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("mouseenter", handleMouseEnter);
      document.removeEventListener("mouseover", handleMouseOver);
      document.removeEventListener("mouseout", handleMouseOut);
      
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      
      document.body.style.cursor = "";
    };
  }, [resolvedTheme]);

  // Calculate cursor size and style based on state and speed
  const getCursorStyle = () => {
    const baseSize = 20;
    let size = baseSize;
    let opacity = 0.8;
    let scale = 1;
    let ringSize = baseSize * 1.5;
    
    switch (state) {
      case "fast":
        size = baseSize * 0.5;
        opacity = 1;
        scale = 1.3;
        ringSize = baseSize * 2.5;
        break;
      case "slow":
        size = baseSize * 1.4;
        opacity = 0.7;
        scale = 0.8;
        ringSize = baseSize * 1.1;
        break;
      case "hover":
        size = baseSize * 1.6;
        opacity = 1;
        scale = 1.4;
        ringSize = baseSize * 2.8;
        break;
      default:
        // Speed-based dynamic sizing
        if (speed > 3) {
          size = baseSize * (0.5 + Math.min(speed / 15, 0.5));
          ringSize = baseSize * (1.5 + Math.min(speed / 8, 1));
        } else if (speed < 0.5) {
          size = baseSize * 1.3;
          ringSize = baseSize * 1.2;
        }
    }
    
    return { size, opacity, scale, ringSize };
  };

  const { size, opacity, scale, ringSize } = getCursorStyle();
  const isDark = resolvedTheme === "dark" || (!resolvedTheme && typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  if (!isEnabled) {
    return null;
  }

  return (
    <div
      ref={cursorRef}
      className="fixed top-0 left-0 pointer-events-none z-[9999]"
      style={{
        opacity: isVisible ? opacity : 0,
        transition: "opacity 0.2s ease-out",
        willChange: "transform",
      }}
    >
      <div
        className="absolute top-1/2 left-1/2 rounded-full border-2 transition-all duration-200 ease-out"
        style={{
          width: `${ringSize}px`,
          height: `${ringSize}px`,
          borderColor: isDark ? "rgba(255, 255, 255, 0.5)" : "rgba(0, 0, 0, 0.5)",
          transform: `translate(-50%, -50%) scale(${scale})`,
          willChange: "transform, width, height",
        }}
      />
      <div
        ref={centerBallRef}
        className="absolute top-1/2 left-1/2 rounded-full transition-all duration-200 ease-out overflow-hidden"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          backgroundColor: state === "hover" 
            ? "rgba(128, 128, 128, 0.5)"
            : (isDark ? "rgba(255, 255, 255, 1)" : "rgba(0, 0, 0, 1)"),
          backdropFilter: state === "hover" ? "invert(1) contrast(1.5)" : "none",
          WebkitBackdropFilter: state === "hover" ? "invert(1) contrast(1.5)" : "none",
          mixBlendMode: state === "hover" ? "normal" : "normal",
          willChange: "transform, width, height, backdrop-filter",
        }}
      />
      {state === "hover" && (
        <div
          className="absolute top-1/2 left-1/2 rounded-full animate-ping"
          style={{
            width: `${ringSize}px`,
            height: `${ringSize}px`,
            border: `2px solid ${isDark ? "rgba(255, 255, 255, 0.3)" : "rgba(0, 0, 0, 0.3)"}`,
            transform: `translate(-50%, -50%)`,
          }}
        />
      )}
    </div>
  );
}
