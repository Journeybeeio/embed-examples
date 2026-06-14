import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import type { ReactNode } from "react";

import { cn } from "@/lib/format";

const NAV = [
  { href: "/forms", label: "Forms" },
  { href: "/portal", label: "Portal" },
  { href: "/examples", label: "Examples" },
];

export const AppShell = ({ children }: { children: ReactNode }) => {
  const { pathname } = useRouter();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-6 px-5">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/journeybee-icon.png"
              width={28}
              height={28}
              alt="Journeybee"
              className="rounded-md"
              priority
            />
            <span className="text-sm font-semibold text-zinc-900">
              Journeybee Embed Examples
            </span>
          </Link>
          <nav className="flex items-center gap-1">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-brand-50 text-brand-700"
                      : "text-zinc-500 hover:text-zinc-900",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <a
            href="https://docs.journeybee.io"
            target="_blank"
            rel="noreferrer"
            className="ml-auto text-sm font-medium text-zinc-500 hover:text-zinc-900"
          >
            Docs ↗
          </a>
        </div>
      </header>
      <main className="mx-auto max-w-[1400px] px-5 py-6">{children}</main>
    </div>
  );
};
