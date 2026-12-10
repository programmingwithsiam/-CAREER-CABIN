"use client";

import {
  memberPurposeOptions,
  type MemberPurpose,
} from "@/lib/user-profile";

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
        তুমি এখানে কী নিয়ে কাজ করবে? / What would you like to work on here?
      </legend>
      <p className="mt-2 text-sm text-[var(--muted)]">
        একাধিক বেছে নিতে পারো / Select all that apply.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {memberPurposeOptions.map((option) => (
          <label
            key={option.value}
            className={`flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
              selected.includes(option.value)
                ? "border-orange-500 bg-orange-500/10"
                : "border-[var(--border)] bg-[var(--surface)]"
            }`}
          >
            <input
              type="checkbox"
              checked={selected.includes(option.value)}
              onChange={() => togglePurpose(option.value)}
              className="mt-1 h-4 w-4 accent-orange-500"
            />
            <span className="text-sm font-medium">
              {option.bn}
              <span className="mt-0.5 block text-xs font-normal text-[var(--muted)]">
                {option.en}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
