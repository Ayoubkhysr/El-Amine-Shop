import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        gold: "bg-gold/25 text-ink border border-gold-deep/40",
        bronze: "bg-bronze text-surface",
        cream: "bg-cream text-bronze border border-hairline",
        success: "bg-success-bg text-success border border-success/20",
        warning: "bg-warning-bg text-warning border border-warning/25",
        danger: "bg-danger-bg text-danger border border-danger/20",
        outline: "border border-hairline text-ink-muted bg-surface",
      },
    },
    defaultVariants: {
      variant: "cream",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
