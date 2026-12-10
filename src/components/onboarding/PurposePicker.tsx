"use client";

import {
  memberPurposeOptions,
  type MemberPurpose,
} from "@/lib/user-profile";
import BilingualText from "@/components/ui/BilingualText";

const purposeIcons: Record<MemberPurpose, string> = {
  academic: "📚",
  "job-prep": "💼",
  "skill-learning": "💡",
  reading: "📖",
  "own-work": "🧑‍💻",
  other: "✨",
};

export default function PurposePicker({
  selected,
  onChange,
  disabled = false,
}: {
  selected: MemberPurpose[];
  onChange: (purposes: MemberPurpose[]) => void;
  disabled?: boolean;
}) {
  function togglePurpose(purpose: MemberPurpose) {
    onChange(
      selected.includes(purpose)
        ? selected.filter((item) => item !== purpose)
        : [...selected, purpose]
    );
  }

  return (
    <fieldset disabled={disabled}>
      <legend className="text-lg font-semibold">
        <BilingualText
          bn="তুমি এখানে কী নিয়ে কাজ করবে?"
          en="What would you like to work on here?"
          englishClassName="text-sm"
        />
      </legend>
      <p className="mt-2">
        <BilingualText
          bn="একাধিক বেছে নিতে পারো"
          en="Select all that apply."
          englishClassName="text-sm"
        />
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {memberPurposeOptions.map((option) => (
          <label
            key={option.value}
            className={`group relative flex min-h-28 cursor-pointer items-center gap-4 rounded-2xl border p-4 transition ${
              selected.includes(option.value)
                ? "border-orange-500 bg-orange-500/10 ring-2 ring-orange-500/30"
                : "border-[var(--border)] bg-[var(--surface)] hover:border-orange-500/50"
            }`}
          >
            <input
              type="checkbox"
              checked={selected.includes(option.value)}
              onChange={() => togglePurpose(option.value)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-elevated)] text-2xl"
            >
              {purposeIcons[option.value]}
            </span>
            <BilingualText
              bn={option.bn}
              en={option.en}
              className="min-w-0 pr-7 font-medium"
              englishClassName="text-xs"
            />
            <span
              aria-hidden="true"
              className={`absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full border text-sm font-bold ${
                selected.includes(option.value)
                  ? "border-orange-500 bg-orange-500 text-white"
                  : "border-[var(--border)] text-transparent"
              }`}
            >
              ✓
            </span>
            <span className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-transparent peer-focus-visible:ring-orange-500 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--surface)]" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
