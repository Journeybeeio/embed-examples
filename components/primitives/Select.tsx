import { forwardRef, type SelectHTMLAttributes } from "react";

import { cn } from "@/lib/format";

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-brand-500",
      className,
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";
