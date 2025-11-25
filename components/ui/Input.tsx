import React from "react";

/**
 * Input.tsx
 * - Glass-like input surface
 * - Accessible placeholder + aria
 * - Focus glow + subtle border
 * - Mobile optimized: Larger tap targets and improved readability
 */

type Props = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, Props>(
  ({ className = "", ...rest }, ref) => {
    return (
      <input
        ref={ref}
        {...rest}
        className={`w-full rounded-full border border-glass-border bg-glass-bg px-4 py-3 placeholder:text-muted-foreground text-foreground text-[15px] outline-none focus:border-ring focus:ring-4 focus:ring-ring/20 transition-all duration-200 shadow-sm backdrop-blur-md min-h-[44px] ${className}`}
        aria-label={rest["aria-label"] || "Chat input"}
      />
    );
  }
);

Input.displayName = "Input";
export default Input;
