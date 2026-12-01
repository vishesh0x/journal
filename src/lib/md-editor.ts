import type { KeyboardEvent } from "react";

/**
 * Small helpers for the Markdown textarea. Every edit goes through the browser's own text insertion,
 * so Ctrl/Cmd+Z undoes toolbar actions too, and always reads the textarea's live value, so text typed
 * while an upload is running is never overwritten.
 */

function replace(el: HTMLTextAreaElement, start: number, end: number, text: string, selStart: number, selEnd = selStart) {
  el.focus();
  el.setSelectionRange(start, end);
  // execCommand keeps the native undo stack; setRangeText is the fallback where it is unsupported.
  const ok = typeof document.execCommand === "function" && document.execCommand("insertText", false, text);
  if (!ok) {
    el.setRangeText(text, start, end, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
  el.setSelectionRange(selStart, selEnd);
}

const lineStart = (v: string, i: number) => v.lastIndexOf("\n", i - 1) + 1;
const lineEnd = (v: string, i: number) => {
  const n = v.indexOf("\n", i);
  return n === -1 ? v.length : n;
};

/** Wraps the selection (or a placeholder) in `before`/`after` and keeps the wrapped text selected. */
export function wrap(el: HTMLTextAreaElement, before: string, after: string, placeholder = "") {
  let { selectionStart: s, selectionEnd: e } = el;
  const { value } = el;
  // A double-clicked word often includes its trailing space; `**word **` would not render as bold.
  while (e > s && /\s/.test(value[e - 1]!)) e--;
  while (s < e && /\s/.test(value[s]!)) s++;
  const inner = value.slice(s, e) || placeholder;
  const at = s + before.length;
  replace(el, s, e, before + inner + after, at, at + inner.length);
}

/** Adds a prefix to every selected line (`# `, `> `, `- `, or numbered `1. 2. 3.`). */
export function prefixLines(el: HTMLTextAreaElement, prefix: string | ((i: number) => string)) {
  const { selectionStart: s, selectionEnd: e, value } = el;
  const from = lineStart(value, s);
  const to = lineEnd(value, e > s && value[e - 1] === "\n" ? e - 1 : e);
  const lines = value.slice(from, to).split("\n");
  const text = lines.map((l, i) => (typeof prefix === "string" ? prefix : prefix(i)) + l.replace(/^(#{1,6} |> |[-*+] |\d+\. )/, "")).join("\n");
  const caret = from + text.length;
  replace(el, from, to, text, lines.length === 1 && !lines[0] ? caret : from, caret);
}

/**
 * Inserts a block (code fence, diagram, divider, image) on its own lines, separated by blank lines.
 * `caretOffset` places the caret inside the inserted text; by default it lands after it.
 */
export function insertBlock(el: HTMLTextAreaElement, block: string, caretOffset?: number, replaceSelection = false) {
  const { value } = el;
  // Without replaceSelection the block never goes over selected text: it follows the line the selection ends on.
  const hasSelection = el.selectionStart !== el.selectionEnd;
  const e = replaceSelection || !hasSelection ? el.selectionEnd : lineEnd(value, el.selectionEnd);
  const s = replaceSelection ? el.selectionStart : e;
  const before = value.slice(0, s);
  const lead = before === "" || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
  const rest = value.slice(e);
  const trail = rest.startsWith("\n\n") ? "" : rest.startsWith("\n") ? "\n" : "\n\n";
  const text = lead + block + trail;
  const caret = s + lead.length + (caretOffset ?? block.length);
  replace(el, s, e, text, caret);
}

/** Fenced code: the selection becomes the code; with none, the caret waits inside the fence. */
export function codeBlock(el: HTMLTextAreaElement, lang = "") {
  const selected = el.value.slice(el.selectionStart, el.selectionEnd);
  const open = "```" + lang + "\n";
  insertBlock(el, `${open}${selected}\n\`\`\``, open.length + selected.length, true);
}

export function link(el: HTMLTextAreaElement) {
  const { selectionStart: s, selectionEnd: e, value } = el;
  const label = value.slice(s, e) || "link text";
  const text = `[${label}](https://)`;
  // select the URL part so it can be typed over
  replace(el, s, e, text, s + label.length + 3, s + text.length - 1);
}

function insideFence(value: string, upTo: number) {
  let open = false;
  for (const line of value.slice(0, upTo).split("\n")) if (/^ {0,3}(```|~~~)/.test(line)) open = !open;
  return open;
}

const LIST_ITEM = /^(\s*)([-*+]|(\d+)([.)]))(\s+)(\[[ xX]\]\s+)?/;

/** Keyboard behaviour shared by the post and page editors. Returns true when it handled the key. */
export function handleMarkdownKeys(e: KeyboardEvent<HTMLTextAreaElement>): boolean {
  const el = e.currentTarget;
  const mod = e.metaKey || e.ctrlKey;
  if (mod && !e.shiftKey && !e.altKey) {
    const key = e.key.toLowerCase();
    if (key === "b") wrap(el, "**", "**", "bold");
    else if (key === "i") wrap(el, "_", "_", "italic");
    else if (key === "k") link(el);
    else return false;
    e.preventDefault();
    return true;
  }

  // Enter in a list continues it; Enter on an empty item ends the list.
  if (e.key !== "Enter" || e.shiftKey || mod || e.altKey || e.nativeEvent.isComposing) return false;
  const { selectionStart: s, selectionEnd: end, value } = el;
  if (s !== end || insideFence(value, s)) return false;
  const from = lineStart(value, s);
  const line = value.slice(from, lineEnd(value, s));
  const m = LIST_ITEM.exec(line);
  if (!m || s < from + m[0].length) return false;
  e.preventDefault();
  if (line.slice(m[0].length).trim() === "") {
    replace(el, from, from + line.length, "", from);
    return true;
  }
  const [, indent = "", bullet = "", num, delim = ".", gap = " ", task] = m;
  const marker = num ? `${Number(num) + 1}${delim}` : bullet;
  const text = `\n${indent}${marker}${gap}${task ? "[ ] " : ""}`;
  replace(el, s, s, text, s + text.length);
  return true;
}
