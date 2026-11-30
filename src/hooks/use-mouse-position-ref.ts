import { RefObject, useEffect, useRef } from "react";

export const useMousePositionRef = (
  containerRef?: RefObject<HTMLElement | SVGElement | null>
) => {
  const positionRef = useRef({ x: 0, y: 0 });
  const centerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const updateCenter = () => {
      if (containerRef?.current) {
        const rect = containerRef.current.getBoundingClientRect();
        centerRef.current = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
      } else {
        centerRef.current = {
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
        };
      }
    };

    const updatePosition = (x: number, y: number) => {
      positionRef.current.x = x - centerRef.current.x;
      positionRef.current.y = y - centerRef.current.y;
    };

    const handleMouseMove = (ev: MouseEvent) => {
      updatePosition(ev.clientX, ev.clientY);
    };

    const handleTouchMove = (ev: TouchEvent) => {
      const touch = ev.touches[0];
      if (touch) {
        updatePosition(touch.clientX, touch.clientY);
      }
    };

    updateCenter();

    const resizeObserver =
      containerRef?.current && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateCenter)
        : null;
    if (resizeObserver && containerRef?.current) {
      resizeObserver.observe(containerRef.current);
    }

    window.addEventListener("resize", updateCenter, { passive: true });
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: true });

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updateCenter);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, [containerRef]);

  return positionRef;
};

