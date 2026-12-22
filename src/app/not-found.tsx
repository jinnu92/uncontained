import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-[70dvh] max-w-md place-items-center px-5 text-center">
      <div>
        <p className="font-mono text-sm text-cyan">404</p>
        <h1 className="mt-2 text-2xl font-bold text-white">Module not found</h1>
        <Link href="/" className="btn btn-primary mt-6">Back to dashboard</Link>
      </div>
    </main>
  );
}
