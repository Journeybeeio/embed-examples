import { cn } from "@/lib/format";

export interface TabItem {
  id: string;
  label: string;
}

export const Tabs = ({
  items,
  active,
  onChange,
  size = "md",
}: {
  items: TabItem[];
  active: string;
  onChange: (id: string) => void;
  size?: "sm" | "md";
}) => (
  <div
    role="tablist"
    className="flex items-center gap-1 border-b border-zinc-200"
  >
    {items.map((item) => {
      const isActive = item.id === active;
      return (
        <button
          key={item.id}
          role="tab"
          aria-selected={isActive}
          onClick={() => onChange(item.id)}
          className={cn(
            "-mb-px border-b-2 font-medium transition-colors",
            size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm",
            isActive
              ? "border-brand-600 text-brand-700"
              : "border-transparent text-zinc-500 hover:text-zinc-800",
          )}
        >
          {item.label}
        </button>
      );
    })}
  </div>
);
