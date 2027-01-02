"use client";

import * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeSanitize from "rehype-sanitize";
import { Check, Copy } from "lucide-react";
import { codeToHtml } from "shiki";
import { useTheme } from "next-themes";

function CodeBlock({
  language,
  code,
}: {
  language: string;
  code: string;
}) {
  const { resolvedTheme } = useTheme();
  const [html, setHtml] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    const theme = resolvedTheme === "light" ? "github-light" : "github-dark";
    codeToHtml(code, {
      lang: language || "text",
      theme,
    })
      .then((result) => {
        if (!cancelled) setHtml(result);
      })
      .catch(() => {
        if (!cancelled) setHtml(null);
      });
    return () => {
      cancelled = true;
    };
  }, [code, language, resolvedTheme]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-lg border border-border bg-secondary/40">
      <div className="flex items-center justify-between border-b border-border bg-secondary/70 px-3 py-1.5 text-[11px] text-muted-foreground">
        <span className="font-mono">{language || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors hover:bg-background hover:text-foreground"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-truth" /> Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" /> Copy
            </>
          )}
        </button>
      </div>
      {html ? (
        <div
          className="overflow-x-auto text-xs leading-relaxed [&>pre]:!m-0 [&>pre]:!bg-transparent [&>pre]:p-3.5"
          // Output is generated strictly by shiki from text code blocks, never raw HTML from LLM
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed">
          <code>{code}</code>
        </pre>
      )}
    </div>
  );
}

/**
 * Converts standard LaTeX delimiters \(...\) and \[...\] emitted by LLMs
 * into $...$ and $$...$$ for remark-math without touching fenced code blocks.
 */
function normalizeLatexDelimiters(markdown: string): string {
  return markdown
    .split(/(```[\s\S]*?```)/g)
    .map((part) => {
      if (part.startsWith("```")) return part;
      return part
        .replace(/\\\[([\s\S]*?)\\\]/g, (_, expr: string) => `$$\n${expr.trim()}\n$$`)
        .replace(/\\\(([\s\S]*?)\\\)/g, (_, expr: string) => `$${expr.trim()}$`);
    })
    .join("");
}

export function MarkdownRenderer({ content }: { content: string }) {
  const normalizedContent = React.useMemo(
    () => normalizeLatexDelimiters(content),
    [content]
  );

  return (
    <div className="space-y-3 text-sm leading-7 text-foreground [&_blockquote]:border-l-2 [&_blockquote]:border-truth/50 [&_blockquote]:pl-3.5 [&_blockquote]:text-muted-foreground [&_h3]:pt-2 [&_h3]:text-sm [&_h3]:font-semibold [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_a]:underline [&_a]:decoration-truth/60 [&_a]:underline-offset-2 [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs [&_td]:border [&_td]:border-border [&_td]:px-2.5 [&_td]:py-1.5 [&_th]:border [&_th]:border-border [&_th]:bg-secondary [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeSanitize, rehypeKatex]}
        components={{
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || "");
            const raw = String(children).replace(/\n$/, "");
            const isBlock = Boolean(match) || raw.includes("\n");
            if (isBlock) {
              return <CodeBlock language={match?.[1] ?? ""} code={raw} />;
            }
            return (
              <code
                className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[12px] text-foreground"
                {...props}
              >
                {children}
              </code>
            );
          },
          a({ href, children }) {
            const safeHref =
              href && (href.startsWith("https://") || href.startsWith("http://"))
                ? href
                : undefined;
            if (!safeHref) return <span>{children}</span>;
            return (
              <a href={safeHref} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
        }}
      >
        {normalizedContent}
      </ReactMarkdown>
    </div>
  );
}
