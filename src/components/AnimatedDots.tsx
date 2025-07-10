import React, { useRef, useEffect } from "react";

interface AnimatedDotsProps {
  children: React.ReactNode;
  isActive: boolean;
  interval?: number;
  className?: string;
}

const AnimatedDots: React.FC<AnimatedDotsProps> = ({
  className,
  children,
  isActive,
  interval = 500,
}) => {
  const dotsRef = useRef<HTMLSpanElement>(null);
  const intervalRef = useRef<number | null>(null);
  const countRef = useRef(0);

  useEffect(
    function manageDotAnimation() {
      if (!isActive) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        if (dotsRef.current) {
          dotsRef.current.textContent = "";
        }
        countRef.current = 0;
        return;
      }

      intervalRef.current = setInterval(() => {
        countRef.current = (countRef.current + 1) % 4;
        if (dotsRef.current) {
          dotsRef.current.textContent = ".".repeat(countRef.current);
        }
      }, interval);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    },
    [isActive, interval]
  );

  if (!isActive) {
    return <span className={className}>{children}</span>;
  }

  return (
    <span className={`flex items-center animate-pulse ${className}`}>
      {children}
      <span ref={dotsRef} className="ml-0.5 w-6 text-left"></span>
    </span>
  );
};

export default AnimatedDots;
