import React from "react";

/**
 * Button.tsx
 * - Apple-style, pill button
 * - Uses CSS variables for colors so dark/light can be tuned in globals.css
 * - Adds press/hover micro-interactions (scale, shadow)
 * - Accessible: supports aria-label, forwarded ref
 */

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost";
};

const Button = React.forwardRef<HTMLButtonElement, Props>(
  ({ className = "", variant = "primary", children, ...rest }, ref) => {
    const base =
      "inline-flex items-center justify-center select-none font-medium transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ring disabled:opacity-50 disabled:pointer-events-none";

    const variants: Record<string, string> = {
      primary:
        // Primary: desaturated Apple-blue look, pill shape
        // Mobile: Increased padding for better tap targets (min 44x44px)
        "bg-btn-primary-bg text-btn-primary-text shadow-[0_4px_14px_0_rgba(0,118,255,0.39)] hover:shadow-[0_6px_20px_rgba(0,118,255,0.23)] hover:-translate-y-[1px] active:scale-[0.96] rounded-full px-6 py-3 min-h-[44px]",
      ghost:
        // Ghost: subtle glass button
        // Mobile: Increased padding for better tap targets
        "bg-transparent text-btn-ghost-text hover:bg-glass-hover active:scale-[0.96] rounded-full px-6 py-3 min-h-[44px]",
    };

    return (
      <button
        ref={ref}
        className={`${base} ${variants[variant]} ${className}`}
        {...rest}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
export default Button;
