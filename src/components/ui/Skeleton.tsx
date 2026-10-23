import React from "react";
import { clsx } from "clsx";

export interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={clsx(
        "animate-pulse rounded-2xl bg-bakery-beige/80",
        className
      )}
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="bg-white rounded-2xl border border-stone-200/70 overflow-hidden shadow-xs p-3.5 space-y-3.5"
    >
      <Skeleton className="aspect-[4/3] w-full rounded-xl" />
      <div className="space-y-2 px-1">
        <Skeleton className="h-3.5 w-24 rounded-full" />
        <Skeleton className="h-5 w-4/5 rounded-lg" />
        <Skeleton className="h-3.5 w-full rounded-lg" />
      </div>
      <div className="flex items-center justify-between pt-2 border-t border-stone-100 px-1">
        <Skeleton className="h-6 w-28 rounded-lg" />
        <Skeleton className="h-10 w-24 rounded-xl" />
      </div>
    </div>
  );
}

export function OrderCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="bg-white rounded-3xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-5 w-40 rounded-lg" />
        <Skeleton className="h-6 w-28 rounded-full" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default Skeleton;

