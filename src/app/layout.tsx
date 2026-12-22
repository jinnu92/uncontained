import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Uncontained: container and Kubernetes security labs", template: "%s · Uncontained" },
  description: "Hands-on container and Kubernetes security training with practice labs.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh">
        <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink/70 backdrop-blur-xl">
          <nav className="mx-auto flex h-14 max-w-[1440px] items-center gap-6 px-5">
            <Link href="/" className="group flex items-center gap-2.5 whitespace-nowrap font-semibold tracking-tight text-white">
              <span aria-hidden className="grid size-7 place-items-center rounded-md border border-cyan/40 bg-cyan/10 font-mono text-xs text-cyan transition group-hover:glow-cyan">
                {"//"}
              </span>
              Uncontained
            </Link>
            <div className="ml-auto flex items-center gap-1 text-sm text-muted">
              <Link href="/" className="hidden rounded-md px-3 py-1.5 hover:bg-white/5 hover:text-white sm:inline">Dashboard</Link>
              <Link href="/#modules" className="hidden rounded-md px-3 py-1.5 hover:bg-white/5 hover:text-white sm:inline">Modules</Link>
              <Link href="/progress" className="rounded-md px-3 py-1.5 hover:bg-white/5 hover:text-white">Progress</Link>
              <Link href="/credits" className="hidden rounded-md px-3 py-1.5 hover:bg-white/5 hover:text-white sm:inline">Credits</Link>
              <span className="ml-2 hidden rounded-full border border-ok/30 bg-ok/10 px-2.5 py-1 font-mono text-[11px] text-ok sm:inline">
                local · offline
              </span>
            </div>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
