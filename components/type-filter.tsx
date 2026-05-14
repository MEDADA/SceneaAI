"use client";

import type { CreatorType } from "@/lib/types";
import { typeDescriptions, typeLabels } from "@/lib/utils";

const filters: Array<CreatorType | "ALL"> = ["ALL", "IMAGE", "VIDEO", "VOICE", "TEXT"];

export function TypeFilter({
  value,
  onChange,
}: {
  value: CreatorType | "ALL";
  onChange: (value: CreatorType | "ALL") => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((filter) => (
        <button
          key={filter}
          type="button"
          onClick={() => onChange(filter)}
          className={`rounded-lg border px-4 py-2 text-left text-sm transition ${
            value === filter
              ? "border-brand bg-brand text-white"
              : "border-line bg-white text-slate-600 hover:border-slate-300 hover:text-ink"
          }`}
        >
          <span className="block font-semibold">{filter === "ALL" ? "全部" : typeLabels[filter]}</span>
          {filter !== "ALL" ? (
            <span className="mt-0.5 block text-xs opacity-75">{typeDescriptions[filter]}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
