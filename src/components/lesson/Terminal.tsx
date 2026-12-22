"use client";
import { useEffect, useRef } from "react";
import "@xterm/xterm/css/xterm.css";

type Props = {
  prompt: string;
  boot: string[];
  onCommand: (cmd: string) => Promise<{ output: string; clear?: boolean }>;
};

const CYAN = "\x1b[38;2;0;240;255m";
const DIM = "\x1b[2m";
const RESET = "\x1b[0m";
const crlf = (s: string) => s.replace(/\r?\n/g, "\r\n");

/** Wrap plain-text lines at spaces or commas so words aren't split across rows. Lines with escape codes are left alone. */
function wordWrap(text: string, cols: number): string {
  if (cols < 20) return text;
  return text
    .split(/\r?\n/)
    .map((line) => {
      if (line.length <= cols || line.includes("\x1b")) return line;
      const out: string[] = [];
      let cur = "";
      for (const tok of line.split(/(?<=[ ,])/)) {
        if (cur && (cur + tok).trimEnd().length > cols) {
          out.push(cur.trimEnd());
          cur = tok.trimStart();
        } else cur += tok;
      }
      if (cur) out.push(cur);
      return out.join("\n");
    })
    .join("\n");
}

/** xterm.js terminal with simple line editing: typing, backspace, history (↑/↓), Ctrl+C, Ctrl+L. */
export default function Terminal({ prompt, boot, onCommand }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const run = useRef(onCommand);
  useEffect(() => {
    run.current = onCommand;
  }, [onCommand]);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      const [{ Terminal: XTerm }, { FitAddon }] = await Promise.all([import("@xterm/xterm"), import("@xterm/addon-fit")]);
      if (disposed || !host.current) return;
      const term = new XTerm({
        fontFamily: '"JetBrains Mono Variable", ui-monospace, Menlo, monospace',
        fontSize: 13,
        lineHeight: 1.35,
        cursorBlink: true,
        convertEol: false,
        theme: {
          background: "#00000000",
          foreground: "#d1d5db",
          cursor: "#00f0ff",
          selectionBackground: "#00f0ff44",
          cyan: "#00f0ff",
          magenta: "#8b5cf6",
          red: "#f43f5e",
          green: "#34d399",
        },
        allowTransparency: true,
      });
      const fit = new FitAddon();
      term.loadAddon(fit);
      term.open(host.current);
      // No keyboard trap: let Tab / Shift+Tab move focus out of the terminal (WCAG 2.1.2).
      term.attachCustomKeyEventHandler((e) => e.key !== "Tab");
      fit.fit();
      const ro = new ResizeObserver(() => fit.fit());
      ro.observe(host.current);

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      for (const line of boot) {
        if (disposed) return;
        term.writeln(crlf(wordWrap(line, term.cols - 1)).split("\r\n").map((l) => `${DIM}${l}${RESET}`).join("\r\n"));
        if (!reduce) await new Promise((r) => setTimeout(r, 120));
      }
      term.writeln(`${DIM}Type ${RESET}${CYAN}help${RESET}${DIM} to list commands,${term.cols < 44 ? "\r\n" : " "}${RESET}${CYAN}hint${RESET}${DIM} if stuck.${RESET}\r\n`);

      const promptStr = `${CYAN}${prompt}${RESET}`;
      let line = "";
      let busy = false;
      const history: string[] = [];
      let hIdx = 0;
      term.write(promptStr);
      host.current?.scrollIntoView({ block: "nearest" });
      term.focus();

      const replaceLine = (text: string) => {
        term.write("\r\x1b[K" + promptStr + text);
        line = text;
      };

      const handle = async (data: string) => {
        if (data === "\r") {
          term.write("\r\n");
          const cmd = line.trim();
          line = "";
          if (cmd) {
            history.push(cmd);
            hIdx = history.length;
            busy = true;
            try {
              const res = await run.current(cmd);
              if (res.clear) term.clear();
              else if (res.output) term.write(crlf(wordWrap(res.output, term.cols - 1)) + "\r\n");
            } catch {
              term.write("\x1b[31mlab request failed\x1b[0m\r\n");
            }
            busy = false;
          }
          term.write(promptStr);
        } else if (data === "\x7f") {
          if (line.length) {
            line = line.slice(0, -1);
            term.write("\b \b");
          }
        } else if (data === "\x03") {
          term.write("^C\r\n" + promptStr);
          line = "";
        } else if (data === "\x0c") {
          term.clear();
        } else if (data === "\x1b[A") {
          if (hIdx > 0) replaceLine(history[--hIdx]);
        } else if (data === "\x1b[B") {
          if (hIdx < history.length - 1) replaceLine(history[++hIdx]);
          else {
            hIdx = history.length;
            replaceLine("");
          }
        } else if (data.startsWith("\x1b")) {
          // ignore other escape sequences (left/right arrows etc.)
        } else {
          const clean = data.replace(/[\x00-\x1f]/g, "");
          if (line.length + clean.length <= 400) {
            line += clean;
            term.write(clean);
          }
        }
      };

      const sub = term.onData(async (data) => {
        if (busy) return;
        // A pasted block of several commands: run them one by one, like a real shell.
        if (data.length > 1 && /[\r\n]/.test(data)) {
          const parts = data.replace(/\r\n?/g, "\n").split("\n");
          for (let k = 0; k < parts.length; k++) {
            if (parts[k]) await handle(parts[k]);
            if (k < parts.length - 1) await handle("\r");
          }
          return;
        }
        await handle(data);
      });

      cleanup = () => {
        sub.dispose();
        ro.disconnect();
        term.dispose();
      };
    })();
    return () => {
      disposed = true;
      cleanup();
    };
  }, [prompt, boot]);

  return <div ref={host} className="term-host h-full min-h-[300px]" aria-label="Lab terminal" />;
}
