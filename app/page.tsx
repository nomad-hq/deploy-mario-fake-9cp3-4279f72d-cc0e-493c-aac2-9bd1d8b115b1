import Link from "next/link";

const FEATURES = [
  {
    icon: "🍄",
    title: "Instant play",
    description:
      "Jump straight into the action. No downloads, no installs — the game runs right in the browser.",
  },
  {
    icon: "👤",
    title: "Player accounts",
    description:
      "Sign up in seconds with secure authentication powered by Nomad. Your progress follows you everywhere.",
  },
  {
    icon: "🏆",
    title: "Scores & progress",
    description:
      "Track your best runs, collected coins and stomped enemies across every session.",
  },
  {
    icon: "🚀",
    title: "Production hosting",
    description:
      "Deployed on Nomad with HTTPS, custom domains and zero-config builds. Ship updates in minutes.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900">
      {/* Hero */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-24 pt-32 text-center">
        <h1 className="text-5xl font-bold tracking-tight text-zinc-900 sm:text-6xl">
          Mini Mario
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-zinc-600">
          The tiny platformer with full-size fun. Create your account, hop in,
          grab the coins and race to the flag — your adventure is saved in the
          cloud.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            href="/sign-up"
            className="rounded-lg bg-black px-6 py-3 font-medium text-white hover:bg-zinc-800"
          >
            Get started
          </Link>
          <Link
            href="/sign-in"
            className="rounded-lg border-2 border-black bg-white px-6 py-3 font-medium text-black hover:bg-zinc-100"
          >
            Sign in
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-32">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm"
            >
              <div className="text-3xl">{feature.icon}</div>
              <h3 className="mt-4 text-lg font-semibold text-zinc-900">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-zinc-600">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-8 text-center text-sm text-zinc-600">
          © {new Date().getFullYear()} Mini Mario — powered by Nomad.
        </div>
      </footer>
    </div>
  );
}
