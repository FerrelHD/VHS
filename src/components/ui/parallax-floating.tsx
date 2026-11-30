"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
} from "react";
import { useAnimationFrame } from "motion/react";

import { cn } from "@/lib/utils";
import { useMousePositionRef } from "@/hooks/use-mouse-position-ref";

interface FloatingContextType {
  registerElement: (id: string, element: HTMLDivElement, depth: number) => void;
  unregisterElement: (id: string) => void;
}

const FloatingContext = createContext<FloatingContextType | null>(null);

interface FloatingProps {
  children: ReactNode;
  className?: string;
  sensitivity?: number;
  easingFactor?: number;
}

const Floating = ({
  children,
  className,
  sensitivity = 1,
  easingFactor = 0.05,
  ...props
}: FloatingProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const elementsMap = useRef(
    new Map<
      string,
      {
        element: HTMLDivElement;
        depth: number;
        currentPosition: { x: number; y: number };
      }
    >()
  );
  const mousePositionRef = useMousePositionRef(containerRef);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const settledRef = useRef(true);

  const registerElement = useCallback(
    (id: string, element: HTMLDivElement, depth: number) => {
      // PRESERVE existing currentPosition so elements NEVER snap or jitter on re-renders
      const existing = elementsMap.current.get(id);
      elementsMap.current.set(id, {
        element,
        depth,
        currentPosition: existing ? existing.currentPosition : { x: 0, y: 0 },
      });
      settledRef.current = false;
    },
    []
  );

  const unregisterElement = useCallback((id: string) => {
    elementsMap.current.delete(id);
  }, []);

  useAnimationFrame((_time, delta) => {
    if (!containerRef.current) return;

    const mx = mousePositionRef.current.x;
    const my = mousePositionRef.current.y;

    // O(1) idle sleep when mouse is stationary and all elements have settled
    if (settledRef.current && mx === lastMouseRef.current.x && my === lastMouseRef.current.y) {
      return;
    }

    lastMouseRef.current.x = mx;
    lastMouseRef.current.y = my;

    // Frame-rate independent easing normalized to 60Hz reference
    const dtSeconds = Math.min(0.1, Math.max(0.001, delta / 1000));
    const alpha = 1 - Math.pow(1 - easingFactor, dtSeconds * 60);
    let anyMoved = false;

    elementsMap.current.forEach((data) => {
      const strength = (data.depth * sensitivity) / 20;
      const newTargetX = mx * strength;
      const newTargetY = my * strength;

      const dx = newTargetX - data.currentPosition.x;
      const dy = newTargetY - data.currentPosition.y;

      if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
        data.currentPosition.x += dx * alpha;
        data.currentPosition.y += dy * alpha;
        data.element.style.transform = `translate3d(${data.currentPosition.x.toFixed(2)}px, ${data.currentPosition.y.toFixed(2)}px, 0)`;
        anyMoved = true;
      }
    });

    settledRef.current = !anyMoved;
  });

  const contextValue = useMemo(
    () => ({ registerElement, unregisterElement }),
    [registerElement, unregisterElement]
  );

  return (
    <FloatingContext.Provider value={contextValue}>
      <div
        ref={containerRef}
        className={cn("absolute top-0 left-0 w-full h-full", className)}
        {...props}
      >
        {children}
      </div>
    </FloatingContext.Provider>
  );
};

export default Floating;

interface FloatingElementProps extends React.HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
  depth?: number;
}

export const FloatingElement = ({
  children,
  className,
  depth = 1,
  style,
  ...props
}: FloatingElementProps) => {
  const elementRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const context = useContext(FloatingContext);

  const registerElement = context?.registerElement;
  const unregisterElement = context?.unregisterElement;

  useEffect(() => {
    if (!elementRef.current || !registerElement || !unregisterElement) return;

    const nonNullDepth = depth ?? 0.01;
    registerElement(id, elementRef.current, nonNullDepth);

    return () => unregisterElement(id);
  }, [depth, id, registerElement, unregisterElement]);

  return (
    <div
      ref={elementRef}
      style={style}
      className={cn("absolute will-change-transform", className)}
      {...props}
    >
      {children}
    </div>
  );
};
