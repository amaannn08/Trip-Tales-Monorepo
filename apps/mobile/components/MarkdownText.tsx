import React from "react";
import { Linking, Platform, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

type Block =
  | { type: "heading"; level: 1 | 2 | 3 | 4; text: string }
  | { type: "paragraph"; text: string }
  | { type: "bullet"; indent: number; text: string }
  | { type: "numbered"; indent: number; num: string; text: string }
  | { type: "quote"; text: string }
  | { type: "code"; content: string }
  | { type: "hr" }
  | { type: "table"; headers: string[]; rows: string[][] };

const MONO_FONT = Platform.OS === "ios" ? "Menlo" : "monospace";

function isSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("-")) return false;
  return /^\|?[\s:]*-{2,}[\s:]*(?:\|[\s:]*-{2,}[\s:]*)+\|?$/.test(trimmed) ||
    /^\|[\s:]*-{2,}[\s:]*\|?$/.test(trimmed);
}

function parseTableCells(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function isLikelyTableLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.startsWith("|")) return false;
  return trimmed.indexOf("|", 1) !== -1;
}

function sanitizeStreamingText(raw: string): string {
  const normalized = raw.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  if (lines.length === 0) return "";
  const last = lines[lines.length - 1];
  // Hide incomplete trailing block markers while tokens arrive.
  if (
    /^\s*(?:#{1,6}|[-*•]|\d+[.)]?|>)\s*$/.test(last) ||
    /^\s*\|[\s|:-]*$/.test(last)
  ) {
    lines.pop();
  }
  return lines.join("\n");
}

function parseBlocks(raw: string, streaming: boolean): Block[] {
  const text = streaming
    ? sanitizeStreamingText(raw)
    : raw.replace(/\r\n?/g, "\n");
  if (!text.trim()) return [];

  const lines = text.split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (/^\s*```/.test(line)) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && /^\s*```\s*$/.test(lines[i])) {
        i++;
      }
      if (codeLines.length > 0) {
        blocks.push({ type: "code", content: codeLines.join("\n") });
      }
      continue;
    }

    // Heading (# .. ####)
    const headingMatch = line.match(/^\s*(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const level = Math.min(headingMatch[1].length, 4) as 1 | 2 | 3 | 4;
      const headingText = headingMatch[2].trim();
      if (headingText) {
        blocks.push({ type: "heading", level, text: headingText });
      }
      i++;
      continue;
    }

    // Horizontal rule
    if (/^\s*(\*{3,}|-{3,}|_{3,})\s*$/.test(line)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    // Markdown table
    if (
      isLikelyTableLine(line) ||
      (trimmed.includes("|") &&
        i + 1 < lines.length &&
        isSeparatorLine(lines[i + 1]))
    ) {
      const tableLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        (lines[i].trim().startsWith("|") || lines[i].includes("|"))
      ) {
        tableLines.push(lines[i]);
        i++;
      }
      const parsedRows = tableLines
        .filter((tl) => !isSeparatorLine(tl))
        .map(parseTableCells)
        .filter((cells) => cells.some((c) => c.length > 0));
      if (parsedRows.length > 0) {
        const [headers, ...rows] = parsedRows;
        blocks.push({ type: "table", headers, rows });
      }
      continue;
    }

    // Blockquote
    if (/^\s*>/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      const quoteText = quoteLines.join("\n").trim();
      if (quoteText) {
        blocks.push({ type: "quote", text: quoteText });
      }
      continue;
    }

    // Bullet list
    const bulletMatch = line.match(/^(\s*)[-*•]\s+(.*)$/);
    if (bulletMatch) {
      const indent = Math.min(Math.floor(bulletMatch[1].length / 2), 2);
      const itemText = bulletMatch[2].trim();
      if (itemText) {
        blocks.push({ type: "bullet", indent, text: itemText });
      }
      i++;
      continue;
    }

    // Numbered list
    const numberedMatch = line.match(/^(\s*)(\d+)[.)]\s+(.*)$/);
    if (numberedMatch) {
      const indent = Math.min(Math.floor(numberedMatch[1].length / 2), 2);
      const itemText = numberedMatch[3].trim();
      if (itemText) {
        blocks.push({
          type: "numbered",
          indent,
          num: numberedMatch[2],
          text: itemText,
        });
      }
      i++;
      continue;
    }

    // Paragraph (coalesce contiguous plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i];
      if (!cur.trim()) break;
      if (
        /^\s*(?:```|#{1,6}\s|>\s?|[-*•]\s+|\d+[.)]\s+|(?:\*{3,}|-{3,}|_{3,})\s*$)/.test(
          cur,
        ) ||
        isLikelyTableLine(cur) ||
        (cur.includes("|") &&
          i + 1 < lines.length &&
          isSeparatorLine(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(cur);
      i++;
    }
    const paraText = paraLines.join("\n").trim();
    if (paraText) {
      blocks.push({ type: "paragraph", text: paraText });
    }
  }

  return blocks;
}

function sanitizeStreamingInline(input: string): string {
  let out = input;

  // Strip unclosed trailing markdown link `(https://...` so raw URL doesn't flash.
  out = out.replace(/\[([^\]]+)\]\([^)\n]*$/, "$1");

  // Auto-close or strip unclosed inline code backtick.
  const backticks = (out.match(/`/g) ?? []).length;
  if (backticks % 2 === 1) {
    if (out.endsWith("`")) {
      out = out.slice(0, -1);
    } else {
      out = out + "`";
    }
  }

  // Handle unclosed **bold** marker.
  const boldMarkers = (out.match(/\*\*/g) ?? []).length;
  if (boldMarkers % 2 === 1) {
    if (/\*{1,3}$/.test(out)) {
      out = out.replace(/\*+$/, "");
    } else {
      out = out + "**";
    }
  }

  // Handle unclosed *italic* marker (ignoring ** pairs).
  const withoutBold = out.replace(/\*\*/g, "");
  const singleStars = (withoutBold.match(/\*/g) ?? []).length;
  if (singleStars % 2 === 1) {
    if (out.endsWith("*")) {
      out = out.slice(0, -1);
    } else {
      out = out + "*";
    }
  }

  return out;
}

type InlineToken =
  | { type: "text"; value: string }
  | { type: "code"; value: string }
  | { type: "bold"; value: string }
  | { type: "italic"; value: string }
  | { type: "link"; label: string; url: string }
  | { type: "citation"; num: string };

function tokenizeInline(input: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  // Order matters: code, bold, italic, markdown link, numeric citation [1]
  const pattern =
    /`([^`\n]+)`|\*\*([^*]+(?:\*(?!\*)[^*]*)*)\*\*|__([^_]+?)__|\*([^*\n]+)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\[(\d{1,2})\]/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({
        type: "text",
        value: input.slice(lastIndex, match.index),
      });
    }

    if (match[1] !== undefined) {
      tokens.push({ type: "code", value: match[1] });
    } else if (match[2] !== undefined) {
      tokens.push({ type: "bold", value: match[2] });
    } else if (match[3] !== undefined) {
      tokens.push({ type: "bold", value: match[3] });
    } else if (match[4] !== undefined) {
      tokens.push({ type: "italic", value: match[4] });
    } else if (match[5] !== undefined && match[6] !== undefined) {
      tokens.push({ type: "link", label: match[5], url: match[6] });
    } else if (match[7] !== undefined) {
      tokens.push({ type: "citation", num: match[7] });
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < input.length) {
    tokens.push({ type: "text", value: input.slice(lastIndex) });
  }

  return tokens;
}

function renderInlineNodes(
  raw: string,
  keyPrefix: string,
  streamingInline = false,
  depth = 0,
): React.ReactNode[] {
  const prepared =
    streamingInline && depth === 0 ? sanitizeStreamingInline(raw) : raw;
  if (!prepared) return [];

  const tokens = tokenizeInline(prepared);
  return tokens.map((tok, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (tok.type) {
      case "text":
        return tok.value;
      case "code":
        return (
          <Text key={key} style={s.inlineCode}>
            {"\u2009"}
            {tok.value}
            {"\u2009"}
          </Text>
        );
      case "bold":
        return (
          <Text key={key} style={s.bold}>
            {depth < 3
              ? renderInlineNodes(tok.value, key, false, depth + 1)
              : tok.value}
          </Text>
        );
      case "italic":
        return (
          <Text key={key} style={s.italic}>
            {depth < 3
              ? renderInlineNodes(tok.value, key, false, depth + 1)
              : tok.value}
          </Text>
        );
      case "link":
        return (
          <Text
            key={key}
            style={s.link}
            onPress={() => {
              Linking.openURL(tok.url).catch(() => {});
            }}
          >
            {tok.label}
          </Text>
        );
      case "citation":
        return (
          <Text key={key} style={s.citation}>
            {"\u2009"}[{tok.num}]{"\u2009"}
          </Text>
        );
    }
  });
}

function MarkdownTable({
  headers,
  rows,
  streaming,
}: {
  headers: string[];
  rows: string[][];
  streaming: boolean;
}) {
  if (headers.length <= 2) {
    return (
      <View style={s.kvTable}>
        <View style={s.kvHeader}>
          <Text style={[s.kvHeaderText, { flex: 1 }]}>
            {renderInlineNodes(headers[0] ?? "", "th0", streaming)}
          </Text>
          {headers[1] !== undefined ? (
            <Text style={[s.kvHeaderText, s.kvRight]}>
              {renderInlineNodes(headers[1], "th1", streaming)}
            </Text>
          ) : null}
        </View>
        {rows.map((row, rIdx) => (
          <View
            key={`row-${rIdx}`}
            style={[s.kvRow, rIdx % 2 === 1 && s.kvRowAlt]}
          >
            <Text style={s.kvKey}>
              {renderInlineNodes(
                row[0] ?? "",
                `r${rIdx}c0`,
                streaming && rIdx === rows.length - 1,
              )}
            </Text>
            {row[1] !== undefined ? (
              <Text style={s.kvVal}>
                {renderInlineNodes(
                  row[1],
                  `r${rIdx}c1`,
                  streaming && rIdx === rows.length - 1,
                )}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
    );
  }

  return (
    <View style={s.cardTable}>
      {rows.length === 0 ? (
        <View style={s.rowCard}>
          <Text style={s.rowCardTitle}>
            {headers.filter(Boolean).join(" · ")}
          </Text>
        </View>
      ) : (
        rows.map((row, rIdx) => {
          const isLastRow = streaming && rIdx === rows.length - 1;
          return (
            <View key={`card-${rIdx}`} style={s.rowCard}>
              {row[0] ? (
                <Text style={s.rowCardTitle}>
                  {renderInlineNodes(row[0], `rc${rIdx}-0`, isLastRow)}
                </Text>
              ) : null}
              {row.slice(1).map((cell, cIdx) => {
                const label = headers[cIdx + 1] ?? `Col ${cIdx + 2}`;
                if (!cell) return null;
                return (
                  <View key={`cell-${cIdx}`} style={s.rowCardPair}>
                    <Text style={s.rowCardLabel}>{label}</Text>
                    <Text style={s.rowCardValue}>
                      {renderInlineNodes(cell, `rc${rIdx}-${cIdx + 1}`, isLastRow)}
                    </Text>
                  </View>
                );
              })}
            </View>
          );
        })
      )}
    </View>
  );
}

export function MarkdownText({
  text,
  streaming = false,
}: {
  text: string;
  streaming?: boolean;
}) {
  const blocks = parseBlocks(text || "", streaming);

  if (blocks.length === 0) {
    return null;
  }

  return (
    <View style={s.root}>
      {blocks.map((block, index) => {
        const isLast = streaming && index === blocks.length - 1;
        const isFirst = index === 0;
        const key = `b-${index}`;

        switch (block.type) {
          case "heading": {
            const headingStyle =
              block.level === 1
                ? s.h1
                : block.level === 2
                  ? s.h2
                  : block.level === 3
                    ? s.h3
                    : s.h4;
            return (
              <Text
                key={key}
                style={[headingStyle, isFirst && { marginTop: 0 }]}
              >
                {renderInlineNodes(block.text, key, isLast)}
              </Text>
            );
          }

          case "paragraph":
            return (
              <Text key={key} style={s.paragraph}>
                {renderInlineNodes(block.text, key, isLast)}
              </Text>
            );

          case "bullet":
            return (
              <View
                key={key}
                style={[s.listRow, { paddingLeft: block.indent * 14 }]}
              >
                <View style={s.bulletDot} />
                <Text style={s.listText}>
                  {renderInlineNodes(block.text, key, isLast)}
                </Text>
              </View>
            );

          case "numbered":
            return (
              <View
                key={key}
                style={[s.listRow, { paddingLeft: block.indent * 14 }]}
              >
                <Text style={s.listNum}>{block.num}.</Text>
                <Text style={s.listText}>
                  {renderInlineNodes(block.text, key, isLast)}
                </Text>
              </View>
            );

          case "quote":
            return (
              <View key={key} style={s.quote}>
                <Text style={s.quoteText}>
                  {renderInlineNodes(block.text, key, isLast)}
                </Text>
              </View>
            );

          case "code":
            return (
              <View key={key} style={s.codeBlock}>
                <Text style={s.codeBlockText}>{block.content}</Text>
              </View>
            );

          case "hr":
            return <View key={key} style={s.hr} />;

          case "table":
            return (
              <MarkdownTable
                key={key}
                headers={block.headers}
                rows={block.rows}
                streaming={isLast}
              />
            );
        }
      })}
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    gap: 6,
  },
  h1: {
    color: theme.colors.forest,
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 24,
    marginTop: 8,
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  h2: {
    color: theme.colors.forest,
    fontSize: 16.5,
    fontWeight: "800",
    lineHeight: 22,
    marginTop: 8,
    marginBottom: 2,
    letterSpacing: -0.15,
  },
  h3: {
    color: theme.colors.forest,
    fontSize: 15.5,
    fontWeight: "700",
    lineHeight: 21,
    marginTop: 6,
    marginBottom: 1,
  },
  h4: {
    color: theme.colors.forest,
    fontSize: 14.5,
    fontWeight: "700",
    lineHeight: 20,
    marginTop: 4,
    marginBottom: 1,
  },
  paragraph: {
    color: theme.colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  bold: {
    fontWeight: "700",
    color: theme.colors.forest,
  },
  italic: {
    fontStyle: "italic",
  },
  inlineCode: {
    fontFamily: MONO_FONT,
    fontSize: 13.5,
    backgroundColor: theme.colors.surface,
    color: theme.colors.forest,
  },
  link: {
    color: theme.colors.primary,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  citation: {
    backgroundColor: theme.colors.mint,
    color: theme.colors.forest,
    fontSize: 12,
    fontWeight: "700",
  },
  listRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.forest,
    marginTop: 8,
  },
  listNum: {
    color: theme.colors.forest,
    fontSize: 14.5,
    fontWeight: "700",
    lineHeight: 22,
    minWidth: 18,
  },
  listText: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  quote: {
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.sea,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  quoteText: {
    color: theme.colors.textSecondary,
    fontSize: 14.5,
    lineHeight: 21,
  },
  codeBlock: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: 10,
  },
  codeBlockText: {
    fontFamily: MONO_FONT,
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.forest,
  },
  hr: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 4,
  },
  kvTable: {
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    overflow: "hidden",
    marginVertical: 2,
  },
  kvHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: theme.colors.mint,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  kvHeaderText: {
    color: theme.colors.forest,
    fontSize: 12.5,
    fontWeight: "700",
  },
  kvRight: {
    textAlign: "right",
    flexShrink: 1,
  },
  kvRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  kvRowAlt: {
    backgroundColor: theme.colors.surface,
  },
  kvKey: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: "600",
  },
  kvVal: {
    flexShrink: 1,
    maxWidth: "52%",
    textAlign: "right",
    color: theme.colors.forest,
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: "700",
  },
  cardTable: {
    gap: 8,
    marginVertical: 2,
  },
  rowCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 10,
    gap: 4,
  },
  rowCardTitle: {
    color: theme.colors.forest,
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20,
    marginBottom: 2,
  },
  rowCardPair: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  rowCardLabel: {
    color: theme.colors.muted,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: "600",
  },
  rowCardValue: {
    flex: 1,
    textAlign: "right",
    color: theme.colors.text,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
  },
});
