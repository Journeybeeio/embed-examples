import Head from "next/head";
import Link from "next/link";

import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/primitives/Badge";
import { Card } from "@/components/primitives/Card";

const TILES = [
  {
    href: "/forms",
    badge: "script SDK",
    title: "Lead forms",
    body: "Embed a Journeybee lead-capture form with one script tag. Customize the theme, prefill fields, and capture submissions via callbacks.",
    cta: "Open forms playground",
  },
  {
    href: "/portal",
    badge: "@journeybee/embed",
    title: "Partner portal",
    body: "Embed the partner portal in an iframe with a secure postMessage bridge. Your backend mints a short-lived SSO token, so the user is signed in with no second login.",
    cta: "Open portal playground",
  },
];

export default function Home() {
  return (
    <AppShell>
      <Head>
        <title>Journeybee Embed Examples</title>
      </Head>

      <div className="mx-auto max-w-3xl py-8 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Embed Journeybee on your own site
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-zinc-500">
          A live playground and copy-paste examples for the two things you can
          embed: lead capture forms and the partner portal. Pass your own props,
          see it render, and grab the exact code.
        </p>
      </div>

      <div className="mx-auto grid max-w-3xl gap-5 sm:grid-cols-2">
        {TILES.map((tile) => (
          <Link key={tile.href} href={tile.href} className="group">
            <Card className="h-full transition-shadow group-hover:shadow-md">
              <div className="flex items-center justify-between">
                <Badge tone="brand">{tile.badge}</Badge>
                <span className="text-zinc-300 transition-colors group-hover:text-brand-600">
                  →
                </span>
              </div>
              <h2 className="mt-3 text-lg font-semibold text-zinc-900">
                {tile.title}
              </h2>
              <p className="mt-1 text-sm text-zinc-500">{tile.body}</p>
              <span className="mt-4 inline-block text-sm font-medium text-brand-700">
                {tile.cta}
              </span>
            </Card>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
