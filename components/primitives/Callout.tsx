import { cva, type VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";

import { cn } from "@/lib/format";

const callout = cva("rounded-lg border px-4 py-3 text-sm", {
  variants: {
    tone: {
      info: "border-brand-200 bg-brand-50 text-brand-900",
      warning: "border-amber-200 bg-amber-50 text-amber-900",
      danger: "border-rose-300 bg-rose-50 text-rose-900",
    },
  },
  defaultVariants: { tone: "info" },
});

const ICON: Record<string, string> = {
  info: "ℹ",
  warning: "⚠",
  danger: "⚠",
};

export const Callout = ({
  tone = "info",
  title,
  children,
  className,
}: VariantProps<typeof callout> & {
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <div className={cn(callout({ tone }), className)}>
    <div className="flex gap-2.5">
      <span aria-hidden className="select-none pt-0.5 font-semibold">
        {ICON[tone ?? "info"]}
      </span>
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className="leading-relaxed [&_code]:rounded [&_code]:bg-black/5 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[12px]">
          {children}
        </div>
      </div>
    </div>
  </div>
);
