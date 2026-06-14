import { CopyButton } from "@/components/primitives/CopyButton";

export const CodeBlock = ({
  code,
  lang,
}: {
  code: string;
  lang?: string;
}) => (
  <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
    <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5">
      <span className="font-mono text-[11px] uppercase tracking-wide text-zinc-400">
        {lang ?? "code"}
      </span>
      <CopyButton value={code} />
    </div>
    <pre className="scrollbar-thin max-h-[420px] overflow-auto p-4">
      <code className="font-mono text-[13px] leading-relaxed text-zinc-100">
        {code}
      </code>
    </pre>
  </div>
);
