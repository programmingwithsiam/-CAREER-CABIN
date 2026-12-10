import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/layout/Navbar";

const features = [
  { title: "A focused place", text: "Purpose-built seating and a calm environment for distraction-free study." },
  { title: "A clear routine", text: "Plan tasks, protect focus blocks, and review progress in one workspace." },
  { title: "Flexible access", text: "Choose the visit or membership that fits the way you study." },
];

const plans = [
  { name: "Day pass", price: "From published rates", text: "Ideal for a short, focused study session.", featured: false },
  { name: "Weekly", price: "Flexible access", text: "Build consistency across a complete study week.", featured: false },
  { name: "Monthly", price: "Best for routines", text: "A stable place for long-term academic work.", featured: true },
];

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#090b0a] text-white">
      <Navbar />

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1fr_0.82fr] lg:px-10 lg:py-28">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/25 bg-orange-500/[0.07] px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-orange-400">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
            Study space + productivity platform
          </div>
          <h1 className="mt-7 max-w-3xl text-[42px] font-semibold leading-[1.05] tracking-[-0.04em] sm:text-6xl lg:text-[72px]">
            A calm place to read, learn, prepare, and grow.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[#94a3a1] sm:text-lg">
            Career Cabin brings a calm physical study space and a practical digital workspace together. Read, learn, prepare for what&apos;s next, or simply finish a good book.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/register" className="rounded-lg bg-orange-500 px-6 py-3.5 text-center text-sm font-semibold text-black hover:bg-orange-400">
              Create an account
            </Link>
            <Link href="/facilities" className="rounded-lg border border-white/10 px-6 py-3.5 text-center text-sm hover:bg-white/5">
              Explore facilities
            </Link>
          </div>
          <p className="mt-5 text-xs text-[#64716c]">Physical membership and in-platform features may be managed separately.</p>
        </div>

        <div className="relative">
          <div className="absolute -inset-8 rounded-full bg-orange-500/[0.06] blur-3xl" />
          <div className="relative rounded-2xl border border-white/[0.09] bg-[#111513] p-3">
            <Image
              src="/images/career-cabin/study-room-01.png"
              alt="People studying at Career Cabin in Jatrabari, Dhaka"
              width={768}
              height={1024}
              priority
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="aspect-[4/5] w-full rounded-xl object-cover"
            />
          </div>
        </div>
      </section>

      <section className="border-y border-white/[0.07] bg-[#0d100e]">
        <div className="mx-auto grid max-w-7xl gap-px px-5 py-8 sm:grid-cols-3 sm:px-8 lg:px-10">
          {features.map((feature, index) => (
            <article key={feature.title} className="border-b border-white/[0.07] py-6 sm:border-b-0 sm:border-r sm:px-6 sm:py-4 sm:last:border-r-0">
              <p className="text-[10px] font-semibold text-orange-400">0{index + 1}</p>
              <h2 className="mt-3 font-semibold">{feature.title}</h2>
              <p className="mt-2 text-sm leading-6 text-[#94a3a1]">{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">One connected routine</p>
            <h2 className="mt-4 max-w-xl text-3xl font-semibold tracking-tight sm:text-5xl">Plan. Focus. Review. Repeat.</h2>
          </div>
          <p className="max-w-lg text-sm leading-7 text-[#94a3a1] lg:justify-self-end">
            Keep assignments organized, run timed focus sessions, take practice tests, and keep a history of the work you complete.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {["Daily planning", "Focus timer", "Mock tests"].map((title, index) => (
            <article key={title} className="rounded-xl border border-white/[0.08] bg-[#111513] p-6">
              <p className="text-xs text-[#64716c]">0{index + 1}</p>
              <h3 className="mt-10 text-lg font-semibold">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-[#94a3a1]">
                {index === 0 ? "Create and complete study tasks with subjects and priorities." : index === 1 ? "Start a distraction-free timer and save completed sessions." : "Answer questions, review a score, and keep test history."}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-[#0d100e] px-5 py-20 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">Membership</p>
            <h2 className="mt-4 text-3xl font-semibold sm:text-5xl">Choose your access.</h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <article key={plan.name} className={`rounded-xl border p-6 ${plan.featured ? "border-orange-500/60 bg-orange-500/[0.06]" : "border-white/[0.08] bg-[#111513]"}`}>
                <p className="font-semibold">{plan.name}</p>
                <p className="mt-6 text-lg text-orange-400">{plan.price}</p>
                <p className="mt-3 min-h-12 text-sm leading-6 text-[#94a3a1]">{plan.text}</p>
                <Link href="/membership" className="mt-7 block border-t border-white/[0.08] pt-5 text-sm text-[#94a3a1] hover:text-white">View details →</Link>
              </article>
            ))}
          </div>
          <p className="mt-5 text-xs text-[#64716c]">Actual availability and prices should be confirmed from the current membership configuration.</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
        <div className="rounded-2xl border border-orange-500/20 bg-[#171a16] p-7 sm:p-10 lg:flex lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">Ready when you are</p>
            <h2 className="mt-4 text-3xl font-semibold sm:text-4xl">Make the next session count.</h2>
          </div>
          <Link href="/register" className="mt-7 inline-block rounded-lg bg-orange-500 px-6 py-3.5 text-sm font-semibold text-black hover:bg-orange-400 lg:mt-0">Get started</Link>
        </div>
      </section>

      <footer className="border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-xs text-[#64716c] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
          <p>© 2026 Career Cabin · Jatrabari, Dhaka</p>
          <div className="flex flex-wrap gap-5">
            <a href="tel:+8801340978998" className="hover:text-white">
              01340-978998
            </a>
            <Link href="/contact" className="hover:text-white">
              Contact & directions
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
