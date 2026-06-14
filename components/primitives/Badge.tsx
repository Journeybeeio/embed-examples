import { cva, type VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";

import { cn } from "@/lib/format";

const badge = cva(
  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide",
  {
    variants: {
      tone: {
        public: "bg-emerald-100 text-emerald-700",
        secret: "bg-rose-100 text-rose-700",
        neutral: "bg-zinc-100 text-zinc-600",
        brand: "bg-brand-100 text-brand-700",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export const Badge = ({
  tone,
  children,
  className,
}: VariantProps<typeof badge> & { children: ReactNode; className?: string }) => (
  <span className={cn(badge({ tone }), className)}>{children}</span>
);
