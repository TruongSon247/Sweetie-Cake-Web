import React from "react";
import { clsx } from "clsx";

export type BadgeVariant =
  | "default"
  | "chocolate"
  | "gold"
  | "rose"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "outline";

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-bakery-cream text-bakery-chocolate border-bakery-beige",
  chocolate: "bg-bakery-chocolate text-white border-bakery-chocolate",
  gold: "bg-bakery-gold-light/60 text-bakery-chocolate border-bakery-gold/40",
  rose: "bg-bakery-pink-light text-bakery-pink-dark border-bakery-pink/30",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  danger: "bg-rose-50 text-rose-700 border-rose-200",
  info: "bg-sky-50 text-sky-700 border-sky-200",
  outline: "bg-white text-stone-700 border-stone-200",
};

export function Badge({
  children,
  variant = "default",
  className,
}: BadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export default Badge;

