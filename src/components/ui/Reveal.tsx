"use client";

import React, { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";

export interface UseInViewOptions {
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
}

export function useInView<T extends HTMLElement = HTMLDivElement>({
  threshold = 0.12,
  rootMargin = "0px 0px -32px 0px",
  once = true,
}: UseInViewOptions = {}) {
  const ref = useRef<T | null>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      setIsInView(true);
      return;
    }

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            if (once) {
              observer.unobserve(entry.target);
            }
          } else if (!once) {
            setIsInView(false);
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once]);

  return { ref, isInView };
}

export interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  threshold?: number;
}

/**
 * Scroll-triggered reveal wrapper.
 * IMPORTANT:
 * - Ends with `transform: none` and `animation-fill-mode: backwards`
 *   (and removes the animation class after completion) so it NEVER leaves
 *   a residual CSS transform on the wrapper.
 * - Do NOT wrap `position: fixed` elements (modals, drawers) with <Reveal>.
 */
export function Reveal({
  children,
  className,
  delayMs = 0,
  threshold = 0.12,
}: RevealProps) {
  const { ref, isInView } = useInView<HTMLDivElement>({
    threshold,
    once: true,
  });
  const [hasFinished, setHasFinished] = useState(false);

  return (
    <div
      ref={ref}
      onAnimationEnd={() => setHasFinished(true)}
      style={
        isInView && !hasFinished && delayMs > 0
          ? { animationDelay: `${delayMs}ms` }
          : undefined
      }
      className={clsx(
        !isInView && "opacity-0 reveal-pending",
        isInView && !hasFinished && "animate-reveal",
        className
      )}
    >
      {children}
    </div>
  );
}

export default Reveal;

