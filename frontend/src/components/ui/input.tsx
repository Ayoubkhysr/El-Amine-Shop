import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          "flex h-11 w-full rounded-lg border border-hairline bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/75 transition-colors focus-visible:border-gold-deep focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-gold/40 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
