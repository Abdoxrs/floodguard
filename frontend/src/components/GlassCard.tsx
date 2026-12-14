"use client";

import { cn } from "@/lib/utils";

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg" | "xl";
  glow?: boolean;
}

export function GlassCard({
  children,
  padding = "md",
  glow = false,
  className,
  ...props
}: GlassCardProps & { children: React.ReactNode }) {
  const pad = {
    none: "p-0",
    sm: "p-3",
    md: "p-5",
    lg: "p-6",
    xl: "p-8",
  }[padding];
  return (
    <div
      {...props}
      className={cn(
        "relative rounded-2xl glass overflow-hidden",
        glow && "glow-cyan",
        pad,
        className,
      )}
    >
      {children}
    </div>
  );
}
