import { useCallback, useState, type ReactNode } from "react";
import { cn } from "@/utils/cn";

export function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("panel p-5", className)}>{children}</div>;
}

export function Tag({
  children,
  className,
  tone = "neutral",
}: {
  children: ReactNode;
  className?: string;
  tone?: "neutral" | "ember" | "blood" | "moss" | "frost";
}) {
  const tones = {
    neutral: "border-ash-600 bg-ash-800/80 text-zinc-300",
    ember: "border-ember-500/40 bg-ember-500/10 text-ember-300",
    blood: "border-blood-400/40 bg-blood-400/10 text-blood-400",
    moss: "border-moss-400/40 bg-moss-400/10 text-moss-400",
    frost: "border-frost-400/40 bg-frost-400/10 text-frost-400",
  } as const;
  return <span className={cn("tag", tones[tone], className)}>{children}</span>;
}

export function SectionHeading({
  kicker,
  title,
  description,
  id,
}: {
  kicker: string;
  title: string;
  description?: string;
  id?: string;
}) {
  return (
    <header className="mb-8 max-w-3xl">
      <p className="mb-2 font-mono text-xs tracking-[0.25em] text-ember-500 uppercase">{kicker}</p>
      <h2 id={id} className="text-3xl sm:text-4xl">
        {title}
      </h2>
      {description ? <p className="mt-3 text-zinc-400">{description}</p> : null}
    </header>
  );
}

export function CodeBlock({
  code,
  language = "ts",
  filename,
}: {
  code: string;
  language?: string;
  filename?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }, [code]);

  return (
    <figure className="panel overflow-hidden">
      <figcaption className="flex items-center justify-between gap-3 border-b border-ash-700/80 bg-ash-850/80 px-4 py-2">
        <span className="flex items-center gap-2 font-mono text-xs text-zinc-400">
          <span className="text-ember-500">{language}</span>
          {filename ? <span className="text-zinc-500">{filename}</span> : null}
        </span>
        <button
          type="button"
          onClick={copy}
          className="rounded-md border border-ash-600 px-2.5 py-1 text-xs text-zinc-300 transition-colors hover:border-ember-500/60 hover:text-ember-300"
        >
          {copied ? "Skopiowano" : "Kopiuj"}
        </button>
      </figcaption>
      <pre className="overflow-x-auto px-4 py-4 font-mono text-[12.5px] leading-relaxed text-zinc-300">
        <code>{code}</code>
      </pre>
    </figure>
  );
}

export function StatCard({
  label,
  value,
  note,
  accent = false,
}: {
  label: string;
  value: string;
  note?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "panel p-4",
        accent && "border-ember-500/40 bg-ember-500/[0.06]",
      )}
    >
      <p className="font-mono text-[11px] tracking-widest text-zinc-500 uppercase">{label}</p>
      <p className={cn("mt-1 font-display text-2xl", accent ? "text-ember-300" : "text-zinc-100")}>
        {value}
      </p>
      {note ? <p className="mt-1 text-xs text-zinc-500">{note}</p> : null}
    </div>
  );
}

export function CheckItem({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2.5 text-sm text-zinc-400">
      <span aria-hidden="true" className="mt-0.5 text-moss-400">
        ✓
      </span>
      <span>{children}</span>
    </li>
  );
}
