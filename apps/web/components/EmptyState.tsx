import Link from "next/link";
import { Inbox, type LucideIcon } from "lucide-react";

type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
  className?: string;
};

// Estado vacío reutilizable: icono + mensaje + CTA opcional, consistente en todo
// el panel admin y el portal de clientes.
export default function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  actionHref,
  actionLabel,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-10 text-center ${className}`}
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-elevated text-muted-foreground">
        <Icon size={20} aria-hidden />
      </span>
      <p className="font-semibold text-foreground">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="mt-1 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-transform hover:scale-105 hover:bg-primary-hover"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
