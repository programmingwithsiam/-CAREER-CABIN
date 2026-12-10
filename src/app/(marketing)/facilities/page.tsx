import Image from "next/image";
import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";

export const metadata: Metadata = {
  title: "Study Space Facilities | Career Cabin, Jatrabari, Dhaka",
  description:
    "Explore Career Cabin's study space and member workspace in Jatrabari, Dhaka.",
};

const photos = [
  {
    src: "/images/career-cabin/study-room-01.png",
    alt: "Career Cabin study room with long shared desk and individual workspaces",
    label: "A place to focus",
    width: 768,
    height: 1024,
  },
  {
    src: "/images/career-cabin/study-room-02.png",
    alt: "People studying at individual wooden desks inside Career Cabin",
    label: "Room to settle in",
    width: 1024,
    height: 768,
  },
  {
    src: "/images/career-cabin/study-room-03.png",
    alt: "Wide view of the Career Cabin reading room",
    label: "Study together",
    width: 206,
    height: 206,
  },
];

const facilities = [
  ["Quiet study zones", "Dedicated areas for sustained, distraction-free work."],
  ["Reliable connectivity", "A connected environment for research, courses and practice."],
  ["Comfortable seating", "Thoughtfully arranged seating for longer study sessions."],
];

export default function Page() {
  return (
    <main className="min-h-screen bg-[#090b0a] text-white">
      <Navbar />
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-400">
          Facilities
        </p>
        <h1 className="mt-5 text-4xl font-semibold sm:text-6xl">
          Built around focus.
        </h1>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-[#94a3a1] sm:text-base">
          Take a look inside Career Cabin&apos;s Jatrabari study space.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo) => (
            <figure
              key={photo.src}
              className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111513]"
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="px-5 py-4 text-sm font-medium">
                {photo.label}
              </figcaption>
            </figure>
          ))}
        </div>

        <h2 className="mt-16 text-2xl font-semibold sm:text-3xl">
          A space made for steady progress
        </h2>
        <div className="mt-7 grid gap-4 md:grid-cols-2">
          {facilities.map(([title, text], index) => (
            <article
              key={title}
              className="rounded-xl border border-white/[0.08] bg-[#111513] p-6"
            >
              <p className="text-xs text-[#64716c]">
                0{index + 1}
              </p>
              <h3 className="mt-8 font-semibold">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-[#94a3a1]">{text}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
