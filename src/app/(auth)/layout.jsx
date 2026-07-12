export default function AuthLayout({ children }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-(--color-canvas) px-4 py-12 dark:bg-(--color-canvas-dark)">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(60% 50% at 20% 15%, color-mix(in srgb, var(--color-accent) 18%, transparent), transparent), radial-gradient(50% 40% at 85% 80%, color-mix(in srgb, var(--color-accent) 12%, transparent), transparent)",
        }}
      />
      {children}
    </div>
  );
}
