import * as React from "react";
import { cn } from "../../lib/utils";

export interface PlasticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  text: string;
}

export function PlasticButton({ text, className, onClick, ...props }: PlasticButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "plastic-button relative inline-block px-4 py-2 rounded-full text-stone-950 font-bold text-sm transition-all duration-200",
        "active:scale-[0.98] flex justify-center items-center select-none cursor-pointer",
        className
      )}
      style={{
        background: `linear-gradient(to bottom, #F5E060, #D4A520)`,
        boxShadow: `0 2px 8px 0 rgba(212, 165, 32, 0.35), 0 1.5px 0 0 rgba(255, 255, 255, 0.45) inset, 0 -2px 8px 0 rgba(139, 101, 0, 0.6) inset`,
        color: '#0e0b02',
        border: 'none',
      }}
      {...props}
    >
      <span className="relative z-10">{text}</span>
      <span
        className="absolute left-1/2 top-0 z-20 w-[80%] h-2/5 -translate-x-1/2 rounded-t-full pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 80%, transparent 100%)",
          filter: "blur(1.5px)",
        }}
      />
      <span
        className="absolute inset-0 z-0 rounded-full pointer-events-none"
        style={{
          boxShadow:
            "0 0 0 2px rgba(255,255,255,0.15) inset, 0 1.5px 0 0 rgba(255,255,255,0.2) inset, 0 -2px 8px 0 rgba(139, 101, 0, 0.25) inset",
        }}
      />
    </button>
  );
}
