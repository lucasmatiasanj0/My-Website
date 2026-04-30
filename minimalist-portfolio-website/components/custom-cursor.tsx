"use client";

import { useEffect, useState, useRef } from "react";
import { useTheme } from "next-themes";

type CursorState = "default" | "hover" | "fast" | "slow";

export function CustomCursor() {
  const { resolvedTheme } = useTheme();
  const [isEnabled, setIsEnabled] = useState(false);

  const cursorRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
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
  const speedRef = useRef(0);
  const isVisibleRef = useRef(false);
  const isDarkRef = useRef(true);

  useEffect(() => {
    isDarkRef.current =
      resolvedTheme === "dark" ||
      (!resolvedTheme &&
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
  }, [resolvedTheme]);

  useEffect(() => {
    const hasHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!hasHover) {
      return;
    }

    setIsEnabled(true);
    document.body.style.cursor = "none";

    const isNativeCursorZone = (el: EventTarget | null): boolean =>
      el instanceof Element && Boolean(el.closest("[data-native-cursor]"));

    /** Hit-test without relying only on elementFromPoint (stacking / transforms). */
    const isPointerOverNativeZone = (clientX: number, clientY: number): boolean => {
      const nodes = document.querySelectorAll("[data-native-cursor]");
      for (const node of nodes) {
        if (!(node instanceof HTMLElement)) continue;
        if (getComputedStyle(node).pointerEvents === "none") continue;
        const r = node.getBoundingClientRect();
        if (
          clientX >= r.left &&
          clientX <= r.right &&
          clientY >= r.top &&
          clientY <= r.bottom
        ) {
          return true;
        }
      }
      return false;
    };

    const isInteractiveTarget = (el: EventTarget | null): boolean => {
      if (!(el instanceof Element)) return false;
      if (isNativeCursorZone(el)) return false;
      return Boolean(
        el.closest("a, button, input, textarea, select, [role='button'], [data-cursor='pointer']")
      );
    };

    const applyFrameStyles = () => {
      const cursor = cursorRef.current;
      const ring = ringRef.current;
      const ball = centerBallRef.current;
      if (!cursor || !ring || !ball) return;

      const state = stateRef.current;
      const speed = speedRef.current;
      const isDark = isDarkRef.current;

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
          if (speed > 3) {
            size = baseSize * (0.5 + Math.min(speed / 15, 0.5));
            ringSize = baseSize * (1.5 + Math.min(speed / 8, 1));
          } else if (speed < 0.5) {
            size = baseSize * 1.3;
            ringSize = baseSize * 1.2;
          }
      }

      cursor.style.opacity = isVisibleRef.current ? String(opacity) : "0";

      ring.style.width = `${ringSize}px`;
      ring.style.height = `${ringSize}px`;
      ring.style.borderColor = isDark ? "rgba(255, 255, 255, 0.5)" : "rgba(0, 0, 0, 0.5)";
      ring.style.transform = `translate(-50%, -50%) scale(${scale})`;

      const hover = state === "hover";
      ball.style.width = `${size}px`;
      ball.style.height = `${size}px`;
      ball.style.backgroundColor = hover
        ? "rgb(255, 255, 255)"
        : isDark
          ? "rgba(255, 255, 255, 1)"
          : "rgba(0, 0, 0, 1)";
      ball.style.boxShadow = hover
        ? isDark
          ? "0 0 0 1px rgba(255,255,255,0.5), 0 0 14px rgba(255,255,255,0.35)"
          : "0 0 0 1px rgba(0,0,0,0.12), 0 0 12px rgba(255,255,255,0.85)"
        : "none";
    };

    const handleMouseMove = (e: MouseEvent) => {
      const topEl = document.elementFromPoint(e.clientX, e.clientY);
      const overNative =
        isPointerOverNativeZone(e.clientX, e.clientY) || isNativeCursorZone(topEl);
      isVisibleRef.current = !overNative;

      const now = Date.now();
      const timeDelta = now - lastTimeRef.current;

      if (lastPositionRef.current.x === -1) {
        lastPositionRef.current = { x: e.clientX, y: e.clientY };
        positionRef.current = { x: e.clientX, y: e.clientY };
        displayPositionRef.current = { x: e.clientX, y: e.clientY };
        ballPositionRef.current = { x: e.clientX, y: e.clientY };
        lastTimeRef.current = now;
        isVisibleRef.current = true;
        lastMoveTimeRef.current = now;
        return;
      }

      const dx = e.clientX - lastPositionRef.current.x;
      const dy = e.clientY - lastPositionRef.current.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const currentSpeed = timeDelta > 0 ? (distance / timeDelta) * 1000 : 0;

      speedRef.current = currentSpeed;
      positionRef.current = { x: e.clientX, y: e.clientY };
      lastMoveTimeRef.current = now;
      lastPositionRef.current = { x: e.clientX, y: e.clientY };
      lastTimeRef.current = now;

      if (!isHoveringRef.current) {
        let newState: CursorState = "default";
        if (currentSpeed > 8) {
          newState = "fast";
        } else if (currentSpeed < 0.5) {
          newState = "slow";
        }
        if (newState !== stateRef.current) {
          stateRef.current = newState;
        }
      }
    };

    const handleMouseLeave = () => {
      isVisibleRef.current = false;
    };

    const handleMouseEnter = () => {
      isVisibleRef.current = true;
    };

    const handleMouseOver = (e: MouseEvent) => {
      if (isInteractiveTarget(e.target)) {
        isHoveringRef.current = true;
        stateRef.current = "hover";
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      const related = e.relatedTarget;
      if (!isInteractiveTarget(related)) {
        isHoveringRef.current = false;
        stateRef.current = "default";
      }
    };

    const animate = () => {
      const cursor = cursorRef.current;
      const ball = centerBallRef.current;
      if (cursor && ball) {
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

        const ringLerp = 0.42;
        displayPositionRef.current.x +=
          (positionRef.current.x - displayPositionRef.current.x) * ringLerp;
        displayPositionRef.current.y +=
          (positionRef.current.y - displayPositionRef.current.y) * ringLerp;

        cursor.style.transform = `translate(${displayPositionRef.current.x}px, ${displayPositionRef.current.y}px) translate(-50%, -50%)`;

        const now = Date.now();
        const mouseStopped = now - lastMoveTimeRef.current > 80;
        const ballLerp = mouseStopped ? 0.35 : 0.62;

        if (!mouseStopped) {
          ballPositionRef.current.x +=
            (positionRef.current.x - ballPositionRef.current.x) * ballLerp;
          ballPositionRef.current.y +=
            (positionRef.current.y - ballPositionRef.current.y) * ballLerp;
        } else {
          ballPositionRef.current.x +=
            (displayPositionRef.current.x - ballPositionRef.current.x) * ballLerp;
          ballPositionRef.current.y +=
            (displayPositionRef.current.y - ballPositionRef.current.y) * ballLerp;
        }

        const offsetX = ballPositionRef.current.x - displayPositionRef.current.x;
        const offsetY = ballPositionRef.current.y - displayPositionRef.current.y;

        ball.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) scale(${currentScale})`;

        applyFrameStyles();
      }
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("mouseenter", handleMouseEnter);
    document.addEventListener("mouseover", handleMouseOver, true);
    document.addEventListener("mouseout", handleMouseOut, true);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("mouseenter", handleMouseEnter);
      document.removeEventListener("mouseover", handleMouseOver, true);
      document.removeEventListener("mouseout", handleMouseOut, true);

      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      document.body.style.cursor = "";
    };
  }, [resolvedTheme]);

  if (!isEnabled) {
    return null;
  }

  return (
    <div
      ref={cursorRef}
      className="fixed top-0 left-0 pointer-events-none z-[10200]"
      style={{
        willChange: "transform, opacity",
      }}
    >
      <div
        ref={ringRef}
        className="absolute top-1/2 left-1/2 rounded-full border-2"
        style={{
          willChange: "transform, width, height",
        }}
      />
      <div
        ref={centerBallRef}
        className="absolute top-1/2 left-1/2 rounded-full overflow-hidden"
        style={{
          willChange: "transform, width, height",
        }}
      />
    </div>
  );
}
