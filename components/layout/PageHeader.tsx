import type { ReactNode } from "react";

export const PageHeader = ({
  title,
  description,
  badge,
}: {
  title: string;
  description: ReactNode;
  badge?: ReactNode;
}) => (
  <div className="mb-5">
    <div className="flex items-center gap-3">
      <h1 className="text-xl font-semibold text-zinc-900">{title}</h1>
      {badge}
    </div>
    <p className="mt-1 max-w-3xl text-sm text-zinc-500">{description}</p>
  </div>
);
