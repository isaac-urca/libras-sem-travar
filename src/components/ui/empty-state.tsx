import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-surface-card px-6 py-10 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary-dark [&>svg]:h-7 [&>svg]:w-7">
          {icon}
        </div>
      ) : null}
      <div className="space-y-1">
        <h3 className="text-signal text-content">{title}</h3>
        {description ? (
          <p className="mx-auto max-w-[28ch] text-guidance text-content-muted">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
