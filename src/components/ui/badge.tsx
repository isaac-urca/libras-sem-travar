import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "accent" | "success" | "muted" | "outline" | "primary";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variants: Record<BadgeVariant, string> = {
  default: "bg-primary-light text-primary-dark",
  primary: "bg-primary text-white",
  accent: "bg-accent-subtle text-accent-hover",
  success: "bg-success-subtle text-emerald-700 dark:text-emerald-300",
  muted: "bg-surface-muted text-content-muted",
  outline: "border border-line text-content-muted",
};

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-label uppercase",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
