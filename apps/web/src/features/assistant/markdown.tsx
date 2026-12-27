import type { ReactNode } from "react";
import Link from "next/link";

export type MarkdownReference = {
  id: string;
  title: string;
  url?: string;
  sourceType?: "official" | "traveller_report";
};

function safeHref(rawUrl: string): { href: string; external: boolean } | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { href: trimmed, external: false };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") {
      return { href: parsed.toString(), external: true };
    }
  } catch {
    return null;
  }
  return null;
}

function findMatchingMarker(
  text: string,
  from: number,
  marker: string,
): number {
  let idx = from;
  while (idx < text.length) {
    const found = text.indexOf(marker, idx);
    if (found === -1) return -1;
    if (found > 0 && text[found - 1] === "\\") {
      idx = found + marker.length;
      continue;
    }
    return found;
  }
  return -1;
}

function findSingleEmphasisEnd(
  text: string,
  from: number,
  char: "*" | "_",
): number {
  for (let i = from; i < text.length; i++) {
    if (text[i] === "\\" && i + 1 < text.length) {
      i++;
      continue;
    }
    if (text[i] !== char) continue;
    if (text[i + 1] === char) {
      i++;
      continue;
    }
    if (text[i - 1] === " ") continue;
    if (char === "_" && i + 1 < text.length && /\w/.test(text[i + 1])) {
      continue;
    }
    return i;
  }
  return -1;
}

function renderCitationBadge(
  numStr: string,
  references: MarkdownReference[] | undefined,
  key: string,
): ReactNode {
  const num = Number(numStr);
  const ref = Number.isInteger(num) && num > 0 ? references?.[num - 1] : undefined;
  const badgeClass =
    "inline-flex items-center justify-center align-super mx-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--tint)] border border-[var(--line-strong)] text-[10.5px] font-bold leading-none text-[var(--accent-hover)] no-underline hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] transition-colors";

  if (ref?.url) {
    const safe = safeHref(ref.url);
    if (safe) {
      return (
        <a
          key={key}
          href={safe.href}
          target="_blank"
          rel="noopener noreferrer"
          title={ref.title}
          aria-label={`Citation ${num}: ${ref.title}`}
          data-citation={numStr}
          className={badgeClass}
        >
          {numStr}
        </a>
      );
    }
  }

  if (ref?.id && !ref.id.startsWith("knowledge:")) {
    return (
      <Link
        key={key}
        href={`/posts/${ref.id}`}
        title={ref.title}
        aria-label={`Citation ${num}: ${ref.title}`}
        data-citation={numStr}
        className={badgeClass}
      >
        {numStr}
      </Link>
    );
  }

  return (
    <a
      key={key}
      href={`#source-${numStr}`}
      title={ref?.title ?? `Source ${numStr}`}
      aria-label={ref ? `Citation ${num}: ${ref.title}` : `Citation ${numStr}`}
      data-citation={numStr}
      className={badgeClass}
    >
      {numStr}
    </a>
  );
}

/** Parses inline Markdown tokens into safe React nodes with zero raw markup leaking. */
function parseInline(
  text: string,
  references?: MarkdownReference[],
  keyPrefix = "in",
): ReactNode[] {
  const nodes: ReactNode[] = [];
  let buffer = "";
  let i = 0;
  let tokenIdx = 0;

  const flush = () => {
    if (buffer) {
      nodes.push(buffer);
      buffer = "";
    }
  };

  while (i < text.length) {
    const ch = text[i];

    // Escaped markdown punctuation
    if (ch === "\\" && i + 1 < text.length && /[\\`*_{}[\]()#+\-.!|>~]/.test(text[i + 1])) {
      buffer += text[i + 1];
      i += 2;
      continue;
    }

    // Inline code: `code` (also closes unclosed ` during live streaming)
    if (ch === "`") {
      const end = text.indexOf("`", i + 1);
      if (end !== -1) {
        flush();
        nodes.push(
          <code
            key={`${keyPrefix}-code-${tokenIdx++}`}
            className="rounded-md border border-[var(--line)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[12.5px] text-[var(--ink)]"
          >
            {text.slice(i + 1, end)}
          </code>,
        );
        i = end + 1;
        continue;
      }
      if (i + 1 >= text.length || text.slice(i + 1).trim() === "") {
        break;
      }
      if (text[i + 1] !== " ") {
        flush();
        nodes.push(
          <code
            key={`${keyPrefix}-code-${tokenIdx++}`}
            className="rounded-md border border-[var(--line)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[12.5px] text-[var(--ink)]"
          >
            {text.slice(i + 1)}
          </code>,
        );
        break;
      }
    }

    // Markdown link [label](url) or citation [1] / [1, 2]
    if (ch === "[") {
      const closeBracket = text.indexOf("]", i + 1);
      if (closeBracket !== -1) {
        const inner = text.slice(i + 1, closeBracket);
        if (text[closeBracket + 1] === "(") {
          const closeParen = text.indexOf(")", closeBracket + 2);
          if (closeParen !== -1) {
            const rawUrl = text.slice(closeBracket + 2, closeParen);
            const safe = safeHref(rawUrl);
            flush();
            const labelNodes = parseInline(
              inner,
              references,
              `${keyPrefix}-lnk-${tokenIdx}`,
            );
            if (safe) {
              nodes.push(
                safe.external ? (
                  <a
                    key={`${keyPrefix}-a-${tokenIdx++}`}
                    href={safe.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[var(--accent-hover)] underline decoration-[var(--line-strong)] underline-offset-2 hover:decoration-[var(--accent)]"
                  >
                    {labelNodes}
                  </a>
                ) : (
                  <Link
                    key={`${keyPrefix}-a-${tokenIdx++}`}
                    href={safe.href}
                    className="font-medium text-[var(--accent-hover)] underline decoration-[var(--line-strong)] underline-offset-2 hover:decoration-[var(--accent)]"
                  >
                    {labelNodes}
                  </Link>
                ),
              );
            } else {
              nodes.push(
                <span key={`${keyPrefix}-txt-${tokenIdx++}`}>{labelNodes}</span>,
              );
            }
            i = closeParen + 1;
            continue;
          }
        }

        if (/^\d+(?:\s*,\s*\d+)*$/.test(inner)) {
          flush();
          const nums = inner.split(",").map((s) => s.trim());
          for (const numStr of nums) {
            nodes.push(
              renderCitationBadge(
                numStr,
                references,
                `${keyPrefix}-cit-${tokenIdx++}`,
              ),
            );
          }
          i = closeBracket + 1;
          continue;
        }
      }
    }

    // Bold + Italic: ***text*** or ___text___ (gracefully handles unclosed markers while streaming)
    if (text.startsWith("***", i) || text.startsWith("___", i)) {
      const marker = text.slice(i, i + 3);
      const end = findMatchingMarker(text, i + 3, marker);
      if (end > i + 3) {
        flush();
        nodes.push(
          <strong
            key={`${keyPrefix}-bi-${tokenIdx++}`}
            className="font-semibold text-[var(--ink)]"
          >
            <em className="italic">
              {parseInline(
                text.slice(i + 3, end),
                references,
                `${keyPrefix}-bi-${tokenIdx}`,
              )}
            </em>
          </strong>,
        );
        i = end + 3;
        continue;
      }
      if (end === -1) {
        if (i + 3 >= text.length || text.slice(i + 3).trim() === "") {
          break;
        }
        if (text[i + 3] !== " ") {
          flush();
          nodes.push(
            <strong
              key={`${keyPrefix}-bi-${tokenIdx++}`}
              className="font-semibold text-[var(--ink)]"
            >
              <em className="italic">
                {parseInline(
                  text.slice(i + 3),
                  references,
                  `${keyPrefix}-bi-${tokenIdx}`,
                )}
              </em>
            </strong>,
          );
          break;
        }
      }
    }

    // Bold: **text** or __text__ (gracefully closes/strips dangling ** while streaming)
    if (text.startsWith("**", i) || text.startsWith("__", i)) {
      const marker = text.slice(i, i + 2);
      const validStart =
        marker === "**" || i === 0 || !/\w/.test(text[i - 1]);
      if (validStart) {
        const end = findMatchingMarker(text, i + 2, marker);
        const validEnd =
          end > i + 2 &&
          (marker === "**" ||
            end + 2 >= text.length ||
            !/\w/.test(text[end + 2]));
        if (validEnd) {
          flush();
          nodes.push(
            <strong
              key={`${keyPrefix}-b-${tokenIdx++}`}
              className="font-semibold text-[var(--ink)]"
            >
              {parseInline(
                text.slice(i + 2, end),
                references,
                `${keyPrefix}-b-${tokenIdx}`,
              )}
            </strong>,
          );
          i = end + 2;
          continue;
        }
        if (end === -1 && marker === "**") {
          if (i + 2 >= text.length || text.slice(i + 2).trim() === "") {
            break;
          }
          if (text[i + 2] !== " ") {
            flush();
            nodes.push(
              <strong
                key={`${keyPrefix}-b-${tokenIdx++}`}
                className="font-semibold text-[var(--ink)]"
              >
                {parseInline(
                  text.slice(i + 2),
                  references,
                  `${keyPrefix}-b-${tokenIdx}`,
                )}
              </strong>,
            );
            break;
          }
        }
      }
    }

    // Strikethrough: ~~text~~
    if (text.startsWith("~~", i)) {
      const end = findMatchingMarker(text, i + 2, "~~");
      if (end > i + 2) {
        flush();
        nodes.push(
          <del
            key={`${keyPrefix}-del-${tokenIdx++}`}
            className="text-[var(--hint)] line-through"
          >
            {parseInline(
              text.slice(i + 2, end),
              references,
              `${keyPrefix}-del-${tokenIdx}`,
            )}
          </del>,
        );
        i = end + 2;
        continue;
      }
    }

    // Italic: *text* or _text_
    if ((ch === "*" || ch === "_") && text[i + 1] !== ch) {
      const validStart =
        i + 1 < text.length &&
        text[i + 1] !== " " &&
        (ch === "*" || i === 0 || !/\w/.test(text[i - 1]));
      if (validStart) {
        const end = findSingleEmphasisEnd(text, i + 1, ch);
        if (end > i + 1) {
          flush();
          nodes.push(
            <em key={`${keyPrefix}-em-${tokenIdx++}`} className="italic">
              {parseInline(
                text.slice(i + 1, end),
                references,
                `${keyPrefix}-em-${tokenIdx}`,
              )}
            </em>,
          );
          i = end + 1;
          continue;
        }
      }
    }

    // Bare HTTPS URL
    if (text.startsWith("https://", i)) {
      const match = /^https:\/\/[^\s<)\]]+/.exec(text.slice(i));
      if (match) {
        const raw = match[0].replace(/[.,;:!?]+$/, "");
        const safe = safeHref(raw);
        if (safe) {
          flush();
          nodes.push(
            <a
              key={`${keyPrefix}-url-${tokenIdx++}`}
              href={safe.href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[var(--accent-hover)] underline decoration-[var(--line-strong)] underline-offset-2 hover:decoration-[var(--accent)] break-all"
            >
              {raw}
            </a>,
          );
          i += raw.length;
          continue;
        }
      }
    }

    buffer += ch;
    i++;
  }

  flush();
  return nodes;
}

type ListItemNode = {
  textLines: string[];
  children: ListBlockNode[];
};

type ListBlockNode = {
  ordered: boolean;
  start: number;
  indent: number;
  items: ListItemNode[];
};

function matchListLine(line: string): {
  indent: number;
  ordered: boolean;
  start: number;
  text: string;
} | null {
  const ul = /^(\s*)(?:[+\-*•])\s+(.*)$/.exec(line);
  if (ul) {
    return {
      indent: ul[1].replace(/\t/g, "  ").length,
      ordered: false,
      start: 1,
      text: ul[2],
    };
  }
  const compactBullet = /^(\s*)•([^\s].*)$/.exec(line);
  if (compactBullet) {
    return {
      indent: compactBullet[1].replace(/\t/g, "  ").length,
      ordered: false,
      start: 1,
      text: compactBullet[2],
    };
  }
  const ol = /^(\s*)(\d+)[.)]\s+(.*)$/.exec(line);
  if (ol) {
    return {
      indent: ol[1].replace(/\t/g, "  ").length,
      ordered: true,
      start: Number(ol[2]) || 1,
      text: ol[3],
    };
  }
  return null;
}

function isHorizontalRule(line: string): boolean {
  return /^\s*(?:-\s*){3,}$|^\s*(?:\*\s*){3,}$|^\s*(?:_\s*){3,}$/.test(line);
}

function matchHeading(line: string): { level: number; text: string } | null {
  const spaced = /^\s{0,3}(#{1,6})\s+(.+?)(?:\s+#+\s*)?$/.exec(line);
  if (spaced) {
    return { level: spaced[1].length, text: spaced[2] };
  }
  const compact = /^\s{0,3}(#{2,6})([^\s#].*?)(?:\s+#+\s*)?$/.exec(line);
  if (compact) {
    return { level: compact[1].length, text: compact[2].trim() };
  }
  return null;
}

function isTableSeparator(line: string): boolean {
  if (!line.includes("|")) return false;
  return /^\s*\|?\s*:?-{2,}:?(?:\s*\|\s*:?-{2,}:?)*\s*\|?\s*$/.test(line);
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells: string[] = [];
  let current = "";
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] === "\\" && trimmed[i + 1] === "|") {
      current += "|";
      i++;
      continue;
    }
    if (trimmed[i] === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += trimmed[i];
  }
  cells.push(current.trim());
  return cells;
}

function parseTableAlignments(line: string): ("left" | "center" | "right")[] {
  return splitTableRow(line).map((cell) => {
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    if (left && right) return "center";
    if (right) return "right";
    return "left";
  });
}

function renderListNode(
  list: ListBlockNode,
  references: MarkdownReference[] | undefined,
  key: string,
): ReactNode {
  const Tag = list.ordered ? "ol" : "ul";
  const listClass = list.ordered
    ? "my-2.5 space-y-1.5 pl-5 list-decimal text-[14.5px] text-[var(--ink)] marker:font-semibold marker:text-[var(--accent)]"
    : "my-2.5 space-y-1.5 pl-5 list-disc text-[14.5px] text-[var(--ink)] marker:text-[var(--accent)]";

  return (
    <Tag
      key={key}
      start={list.ordered && list.start !== 1 ? list.start : undefined}
      className={listClass}
    >
      {list.items.map((item, idx) => (
        <li key={`${key}-li-${idx}`} className="leading-[1.6] pl-1">
          {item.textLines.map((ln, lineIdx) => (
            <span key={`${key}-li-${idx}-ln-${lineIdx}`}>
              {lineIdx > 0 && <br />}
              {parseInline(ln, references, `${key}-li-${idx}-in-${lineIdx}`)}
            </span>
          ))}
          {item.children.map((child, cIdx) =>
            renderListNode(child, references, `${key}-li-${idx}-sub-${cIdx}`),
          )}
        </li>
      ))}
    </Tag>
  );
}

function parseListBlock(
  lines: string[],
  startIdx: number,
): { node: ListBlockNode; nextIdx: number } {
  const first = matchListLine(lines[startIdx])!;
  const root: ListBlockNode = {
    ordered: first.ordered,
    start: first.start,
    indent: first.indent,
    items: [],
  };
  const stack: ListBlockNode[] = [root];

  let idx = startIdx;
  while (idx < lines.length) {
    const line = lines[idx];
    if (line.trim() === "") {
      let peek = idx + 1;
      while (peek < lines.length && lines[peek].trim() === "") peek++;
      const nextList = peek < lines.length ? matchListLine(lines[peek]) : null;
      if (nextList && nextList.indent >= root.indent) {
        idx = peek;
        continue;
      }
      break;
    }

    const matched = matchListLine(line);
    if (!matched) {
      // Indented continuation line inside current list item
      const leadingSpaces = /^(\s+)/.exec(line)?.[1].replace(/\t/g, "  ").length ?? 0;
      const topList = stack[stack.length - 1];
      const currentItem = topList.items[topList.items.length - 1];
      if (
        currentItem &&
        leadingSpaces > topList.indent &&
        !isHorizontalRule(line) &&
        !matchHeading(line) &&
        !/^\s*>/.test(line)
      ) {
        currentItem.textLines.push(line.trim());
        idx++;
        continue;
      }
      break;
    }

    if (matched.indent < root.indent) break;

    // Pop stack back to matching indent level
    while (stack.length > 1 && matched.indent < stack[stack.length - 1].indent) {
      stack.pop();
    }

    const currentList = stack[stack.length - 1];
    if (matched.indent > currentList.indent && currentList.items.length > 0) {
      const parentItem = currentList.items[currentList.items.length - 1];
      const nested: ListBlockNode = {
        ordered: matched.ordered,
        start: matched.start,
        indent: matched.indent,
        items: [{ textLines: [matched.text], children: [] }],
      };
      parentItem.children.push(nested);
      stack.push(nested);
    } else if (
      matched.ordered !== currentList.ordered &&
      stack.length === 1 &&
      currentList.items.length > 0
    ) {
      break;
    } else {
      currentList.items.push({ textLines: [matched.text], children: [] });
    }

    idx++;
  }

  return { node: root, nextIdx: idx };
}

function renderHeading(
  level: number,
  text: string,
  references: MarkdownReference[] | undefined,
  key: string,
): ReactNode {
  const inline = parseInline(text, references, `${key}-in`);

  if (level === 1) {
    return (
      <h1
        key={key}
        className="font-sans text-[19px] font-bold tracking-tight text-[var(--ink)] normal-case m-0 mt-5 mb-2 first:mt-0"
      >
        {inline}
      </h1>
    );
  }

  if (level === 2) {
    return (
      <h2
        key={key}
        className="font-sans text-[16.5px] font-bold tracking-tight text-[var(--ink)] normal-case m-0 mt-5 mb-2 pt-3 border-t border-[var(--line)] first:mt-0 first:pt-0 first:border-t-0"
      >
        {inline}
      </h2>
    );
  }

  if (level === 3) {
    return (
      <h3
        key={key}
        className="flex items-center gap-2 font-sans text-[15px] font-semibold tracking-tight text-[var(--ink)] normal-case m-0 mt-4 mb-1.5 pt-3 border-t border-[var(--line)] first:mt-0 first:pt-0 first:border-t-0"
      >
        <span
          aria-hidden="true"
          className="inline-block h-4 w-1 shrink-0 rounded-full bg-[var(--accent)]"
        />
        <span>{inline}</span>
      </h3>
    );
  }

  return (
    <h4
      key={key}
      className="font-sans text-[14px] font-semibold tracking-normal text-[var(--ink)] normal-case m-0 mt-3 mb-1 first:mt-0"
    >
      {inline}
    </h4>
  );
}

function parseBlocks(
  lines: string[],
  references?: MarkdownReference[],
  keyPrefix = "blk",
): ReactNode[] {
  const elements: ReactNode[] = [];
  let idx = 0;
  let blockNum = 0;

  while (idx < lines.length) {
    const line = lines[idx];

    if (line.trim() === "") {
      idx++;
      continue;
    }

    // Fenced code block
    const fence = /^\s*```(.*)$/.exec(line);
    if (fence) {
      const codeLines: string[] = [];
      idx++;
      while (idx < lines.length && !/^\s*```\s*$/.test(lines[idx])) {
        codeLines.push(lines[idx]);
        idx++;
      }
      if (idx < lines.length) idx++;
      elements.push(
        <pre
          key={`${keyPrefix}-pre-${blockNum++}`}
          className="my-3 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3.5 text-[12.5px] leading-relaxed text-[var(--ink)]"
        >
          <code className="font-mono">{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // Horizontal rule
    if (isHorizontalRule(line)) {
      elements.push(
        <hr
          key={`${keyPrefix}-hr-${blockNum++}`}
          className="my-4 border-0 border-t border-[var(--line)]"
        />,
      );
      idx++;
      continue;
    }

    // Headings (# .. ####)
    const heading = matchHeading(line);
    if (heading) {
      elements.push(
        renderHeading(
          heading.level,
          heading.text,
          references,
          `${keyPrefix}-h-${blockNum++}`,
        ),
      );
      idx++;
      continue;
    }

    // Blockquote (> ...)
    if (/^\s{0,3}>/.test(line)) {
      const quoteLines: string[] = [];
      while (idx < lines.length && /^\s{0,3}>/.test(lines[idx])) {
        quoteLines.push(lines[idx].replace(/^\s{0,3}>\s?/, ""));
        idx++;
      }
      const qKey = `${keyPrefix}-bq-${blockNum++}`;
      elements.push(
        <blockquote
          key={qKey}
          className="my-3 rounded-r-xl border-l-4 border-[var(--accent)] bg-[var(--tint)] px-3.5 py-2.5 text-[14px] text-[var(--ink)] leading-relaxed"
        >
          {parseBlocks(quoteLines, references, qKey)}
        </blockquote>,
      );
      continue;
    }

    // Markdown table (| Col | Col |)
    if (
      line.includes("|") &&
      idx + 1 < lines.length &&
      isTableSeparator(lines[idx + 1])
    ) {
      const headers = splitTableRow(line);
      const alignments = parseTableAlignments(lines[idx + 1]);
      idx += 2;
      const rows: string[][] = [];
      while (
        idx < lines.length &&
        lines[idx].trim() !== "" &&
        lines[idx].includes("|") &&
        !isHorizontalRule(lines[idx]) &&
        !matchHeading(lines[idx]) &&
        !/^\s{0,3}>/.test(lines[idx])
      ) {
        rows.push(splitTableRow(lines[idx]));
        idx++;
      }
      const tKey = `${keyPrefix}-tbl-${blockNum++}`;
      elements.push(
        <div
          key={tKey}
          className="my-3 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--paper)]"
        >
          <table className="w-full border-collapse text-left text-[13.5px]">
            <thead className="bg-[var(--surface-2)] text-[var(--ink)]">
              <tr>
                {headers.map((header, cIdx) => {
                  const align = alignments[cIdx] ?? "left";
                  const alignClass =
                    align === "right"
                      ? "text-right"
                      : align === "center"
                        ? "text-center"
                        : "text-left";
                  return (
                    <th
                      key={`${tKey}-th-${cIdx}`}
                      className={`border-b border-[var(--line)] px-3 py-2 font-semibold whitespace-nowrap ${alignClass}`}
                    >
                      {parseInline(header, references, `${tKey}-th-${cIdx}`)}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr
                  key={`${tKey}-tr-${rIdx}`}
                  className="border-b border-[var(--line)] last:border-b-0 even:bg-[var(--cloud)]/60"
                >
                  {headers.map((_, cIdx) => {
                    const align = alignments[cIdx] ?? "left";
                    const alignClass =
                      align === "right"
                        ? "text-right"
                        : align === "center"
                          ? "text-center"
                          : "text-left";
                    return (
                      <td
                        key={`${tKey}-td-${rIdx}-${cIdx}`}
                        className={`px-3 py-2 text-[var(--ink)] align-top ${alignClass}`}
                      >
                        {parseInline(
                          row[cIdx] ?? "",
                          references,
                          `${tKey}-td-${rIdx}-${cIdx}`,
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Bullet / Numbered list
    if (matchListLine(line)) {
      const { node, nextIdx } = parseListBlock(lines, idx);
      elements.push(
        renderListNode(node, references, `${keyPrefix}-lst-${blockNum++}`),
      );
      idx = nextIdx;
      continue;
    }

    // Paragraph (stop before any block boundary)
    const paraLines: string[] = [];
    while (idx < lines.length) {
      const cur = lines[idx];
      if (
        cur.trim() === "" ||
        /^\s*```/.test(cur) ||
        isHorizontalRule(cur) ||
        matchHeading(cur) ||
        /^\s{0,3}>/.test(cur) ||
        matchListLine(cur) ||
        (cur.includes("|") &&
          idx + 1 < lines.length &&
          isTableSeparator(lines[idx + 1]))
      ) {
        break;
      }
      paraLines.push(cur);
      idx++;
    }
    if (paraLines.length > 0) {
      const pKey = `${keyPrefix}-p-${blockNum++}`;
      elements.push(
        <p
          key={pKey}
          className="my-2.5 first:mt-0 last:mb-0 text-[14.5px] leading-[1.65] text-[var(--ink)]"
        >
          {paraLines.map((ln, lIdx) => (
            <span key={`${pKey}-ln-${lIdx}`}>
              {lIdx > 0 && <br />}
              {parseInline(ln, references, `${pKey}-in-${lIdx}`)}
            </span>
          ))}
        </p>,
      );
    }
  }

  return elements;
}

function unwrapJsonAnswer(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return raw;

  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (withoutFence.startsWith("{")) {
    try {
      const parsed = JSON.parse(withoutFence) as unknown;
      if (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed) &&
        typeof (parsed as Record<string, unknown>).answer === "string"
      ) {
        return (parsed as { answer: string }).answer;
      }
    } catch {
      if (/^\{\s*"answer"\s*:\s*"?$/.test(withoutFence)) {
        return "";
      }
      const partial = /^\{\s*"answer"\s*:\s*"([\s\S]*)$/.exec(withoutFence);
      if (partial) {
        let inner = partial[1].replace(/"\s*\}\s*$/, "");
        if (inner.endsWith("\\") && !inner.endsWith("\\\\")) {
          inner = inner.slice(0, -1);
        }
        return inner
          .replace(/\\n/g, "\n")
          .replace(/\\r/g, "\r")
          .replace(/\\t/g, "\t")
          .replace(/\\"/g, '"')
          .replace(/\\\//g, "/")
          .replace(/\\\\/g, "\\");
      }
    }
  }
  return raw;
}

/**
 * Renders LLM trip plans and itinerary markdown into styled, XSS-safe React
 * elements with headings, lists, tables, blockquotes, links, and [n] citations.
 */
export function MarkdownContent({
  content,
  references,
  className,
}: {
  content: string;
  references?: MarkdownReference[];
  className?: string;
}) {
  const normalized = unwrapJsonAnswer(content);
  if (!normalized.trim()) return null;
  const lines = normalized.replace(/\r\n?/g, "\n").split("\n");
  return (
    <div className={`min-w-0 break-words ${className ?? ""}`}>
      {parseBlocks(lines, references)}
    </div>
  );
}
