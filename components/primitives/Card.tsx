import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/format";

const card = cva("rounded-xl border shadow-card", {
  variants: {
    variant: {
      default: "border-zinc-200 bg-white",
      warning: "border-amber-200 bg-amber-50",
      info: "border-brand-200 bg-brand-50",
      danger: "border-rose-200 bg-rose-50",
    },
    padding: {
      none: "",
      sm: "p-4",
      md: "p-5",
    },
  },
  defaultVariants: { variant: "default", padding: "md" },
});

export interface CardProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof card> {}

export const Card = ({ className, variant, padding, ...props }: CardProps) => (
  <div className={cn(card({ variant, padding }), className)} {...props} />
);

export const CardHeader = ({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) => (
  <div className="flex items-start justify-between gap-3 border-b border-zinc-100 px-5 py-4">
    <div>
      <h3 className="text-sm font-semibold text-zinc-900">{title}</h3>
      {description && (
        <p className="mt-0.5 text-xs text-zinc-500">{description}</p>
      )}
    </div>
    {action}
  </div>
);
