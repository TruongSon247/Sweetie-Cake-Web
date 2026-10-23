import React from "react";
import { clsx } from "clsx";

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
      className={clsx(
        "bg-white rounded-3xl border border-stone-200/80 shadow-xs p-8 sm:p-12 text-center flex flex-col items-center justify-center max-w-xl mx-auto",
        className
      )}
    >
      {icon && (
        <div className="w-16 h-16 rounded-full bg-bakery-cream flex items-center justify-center text-bakery-chocolate mb-4 border border-bakery-beige">
          {icon}
        </div>
      )}
      <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
        {title}
      </h3>
      {description && (
        <p className="text-sm text-bakery-muted mt-2 max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export default EmptyState;

