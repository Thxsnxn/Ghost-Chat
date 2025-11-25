import React from "react";

/**
 * ScrollArea.tsx
 * - Custom scrollbar styling (macOS style)
 * - Glass panel container
 * - Mobile optimized: Smooth scrolling with iOS touch support
 */

type Props = React.HTMLAttributes<HTMLDivElement>;

const ScrollArea = React.forwardRef<HTMLDivElement, Props>(
  ({ className = "", children, ...rest }, ref) => {
    return (
      <div
        ref={ref}
        className={`overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300/50 scrollbar-track-transparent hover:scrollbar-thumb-gray-400/50 transition-colors ${className}`}
        style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
        {...rest}
      >
        {children}
      </div>
    );
  }
);

ScrollArea.displayName = "ScrollArea";
export default ScrollArea;
