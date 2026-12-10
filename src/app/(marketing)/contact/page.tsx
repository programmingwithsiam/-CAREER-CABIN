import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";

export const metadata: Metadata = {
  title: "Contact Career Cabin | Jatrabari, Dhaka",
  description:
    "Call Career Cabin or visit our Jatrabari, Dhaka study space, open from 8:00 AM to 11:00 PM.",
};

const address =
  "Meghna Tower, 1/1, Rofiqul Islam Road, Gobindpur, Shonir Akhra, Jatrabari, Dhaka-1236, Bangladesh";
const mapUrl =
  "https://www.google.com/maps/search/?api=1&query=23.702473071314%2C90.451494189911";

export default function Page() {
  return (
    <main className="min-h-screen bg-[#090b0a] text-white">
      <Navbar />
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">
          Contact
        </p>
        <h1 className="mt-5 text-4xl font-semibold sm:text-6xl">
          Come study with us.
        </h1>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-[#94a3a1] sm:text-base">
          Call or message Career Cabin, or get directions to our study space in
          Jatrabari.
        </p>

        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          <a
            href="tel:+8801340978998"
            className="rounded-2xl border border-white/[0.08] bg-[#111513] p-6 transition hover:border-orange-500/40"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
              Call us
            </p>
            <p className="mt-4 text-xl font-semibold">01340-978998</p>
            <p className="mt-2 text-sm text-[#94a3a1]">Tap to call</p>
          </a>

          <a
            href="https://m.me/CareerCabin"
            target="_blank"
            rel="noreferrer"
            className="rounded-2xl border border-white/[0.08] bg-[#111513] p-6 transition hover:border-orange-500/40"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
              Messenger
            </p>
            <p className="mt-4 text-xl font-semibold">Career Cabin</p>
            <p className="mt-2 text-sm text-[#94a3a1]">Send us a message ↗</p>
          </a>

          <div className="rounded-2xl border border-white/[0.08] bg-[#111513] p-6 lg:col-span-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
              Visit us
            </p>
            <address className="mt-4 text-sm not-italic leading-7 text-[#d4d8d6]">
              {address}
            </address>
            <a
              href={mapUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-orange-400"
            >
              Open map ↗
            </a>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <section className="rounded-2xl border border-white/[0.08] bg-[#111513] p-6 sm:p-8">
            <h2 className="font-semibold">WhatsApp</h2>
            <p className="mt-2 text-sm text-[#94a3a1]">
              Our WhatsApp number will be added soon.
            </p>
            <button
              type="button"
              disabled
              className="mt-5 min-h-11 rounded-lg bg-emerald-700/40 px-4 py-2.5 text-sm font-semibold text-emerald-100/70 disabled:cursor-not-allowed"
            >
              WhatsApp number coming soon
            </button>
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-[#111513] p-6 sm:p-8">
            <h2 className="font-semibold">Opening hours</h2>
            <p className="mt-2 text-sm text-[#94a3a1]">
              8:00 AM–11:00 PM
            </p>
          </section>
        </div>
      </section>
    </main>
  );
}
