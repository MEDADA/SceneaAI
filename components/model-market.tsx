"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ModelCard } from "@/components/model-card";
import { TypeFilter } from "@/components/type-filter";
import type { CreatorModel, CreatorType } from "@/lib/types";

export function ModelMarket({ models: initialModels }: { models: CreatorModel[] }) {
  const searchParams = useSearchParams();
  const initialType = searchParams.get("type") as CreatorType | null;
  const [type, setType] = useState<CreatorType | "ALL">(
    initialType && ["IMAGE", "VIDEO", "VOICE", "TEXT"].includes(initialType) ? initialType : "ALL",
  );

  const models = useMemo(
    () => (type === "ALL" ? initialModels : initialModels.filter((model) => model.type === type)),
    [initialModels, type],
  );

  return (
    <section className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8">
      <TypeFilter value={type} onChange={setType} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {models.map((model) => (
          <ModelCard key={model.id} model={model} />
        ))}
      </div>
    </section>
  );
}
