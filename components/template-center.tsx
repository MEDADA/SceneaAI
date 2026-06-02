"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { TemplateCard } from "@/components/template-card";
import { TypeFilter } from "@/components/type-filter";
import type { CreatorTemplate, CreatorType } from "@/lib/types";

export function TemplateCenter({ templates: initialTemplates }: { templates: CreatorTemplate[] }) {
  const searchParams = useSearchParams();
  const initialType = searchParams.get("type") as CreatorType | null;
  const [type, setType] = useState<CreatorType | "ALL">(
    initialType && ["IMAGE", "VIDEO", "VOICE", "TEXT"].includes(initialType) ? initialType : "ALL",
  );

  const templates = useMemo(
    () => (type === "ALL" ? initialTemplates : initialTemplates.filter((template) => template.type === type)),
    [initialTemplates, type],
  );

  return (
    <section className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8">
      <TypeFilter value={type} onChange={setType} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {templates.map((template) => (
          <TemplateCard key={template.id} template={template} />
        ))}
      </div>
    </section>
  );
}
