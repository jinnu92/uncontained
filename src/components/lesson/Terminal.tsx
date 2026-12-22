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
      fit.fit();
      const ro = new ResizeObserver(() => fit.fit());
      ro.observe(host.current);

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      for (const line of boot) {
        if (disposed) return;
        term.writeln(`${DIM}${line}${RESET}`);
        if (!reduce) await new Promise((r) => setTimeout(r, 120));
      }
      term.writeln(`${DIM}Type ${RESET}${CYAN}help${RESET}${DIM} to list commands, ${RESET}${CYAN}hint${RESET}${DIM} if stuck.${RESET}\r\n`);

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

      const sub = term.onData(async (data) => {
        if (busy) return;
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
              else if (res.output) term.write(crlf(res.output) + "\r\n");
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
