import { forwardRef, type InputHTMLAttributes } from "react";

import { cn } from "@/lib/format";

export const TextInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }
>(({ className, invalid, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "w-full rounded-lg border bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-brand-500",
      invalid ? "border-rose-400 focus:ring-rose-400" : "border-zinc-300",
      className,
    )}
    {...props}
  />
));
TextInput.displayName = "TextInput";
