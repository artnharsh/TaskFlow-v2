import { useId, useRef } from "react";
import { useInView } from "framer-motion";
import type { LucideIcon } from "lucide-react";

interface DrawIconProps {
  icon: LucideIcon;
  className?: string;
  delay?: number;
  baseClassName?: string;
  traceColor?: string;
}

const DrawIcon = ({ icon: Icon, className = "", delay = 0, baseClassName = "text-faint/60", traceColor }: DrawIconProps) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const gradId = useId().replace(/:/g, "");
  const stroke = traceColor ?? `url(#${gradId})`;

  return (
    <span
      ref={ref}
      className="relative inline-grid place-items-center"
      style={{ "--draw-delay": `${delay}s`, "--trace-stroke": stroke } as React.CSSProperties}
    >
      {!traceColor && (
        <svg aria-hidden="true" width="0" height="0" className="absolute">
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#57a47b" />
              <stop offset="55%" stopColor="#2f8159" />
              <stop offset="100%" stopColor="#1d5038" />
            </linearGradient>
          </defs>
        </svg>
      )}
      <Icon className={`${className} ${baseClassName}`} />
      <Icon className={`icon-draw absolute inset-0 ${className}${inView ? " is-drawing" : ""}`} />
    </span>
  );
};

export default DrawIcon;
