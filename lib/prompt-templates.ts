import type { CreatorTemplate } from "@/lib/types";

export type TemplateInputValues = Record<string, string>;

export function createInitialTemplateValues(template?: CreatorTemplate | null): TemplateInputValues {
  if (!template) {
    return {};
  }

  return template.inputSchema.reduce<TemplateInputValues>((values, field) => {
    values[field.name] = field.defaultValue || "";
    return values;
  }, {});
}

export function compileTemplatePrompt(template: CreatorTemplate, values: TemplateInputValues) {
  const normalizedValues = template.inputSchema.reduce<TemplateInputValues>((result, field) => {
    result[field.name] = String(values[field.name] || field.defaultValue || "").trim();
    return result;
  }, {});

  const missingFields = template.inputSchema
    .filter((field) => field.required && !normalizedValues[field.name])
    .map((field) => field.label);

  if (missingFields.length > 0) {
    return {
      ok: false as const,
      error: `请先填写：${missingFields.join("、")}`,
      values: normalizedValues,
    };
  }

  const prompt = renderTemplate(template.promptTemplate, normalizedValues);

  return {
    ok: true as const,
    prompt,
    values: normalizedValues,
    systemPrompt: template.systemPrompt,
    negativePrompt: template.negativePrompt,
    defaultParams: template.defaultParams,
    outputSchema: template.outputSchema,
  };
}

export function renderTemplate(template: string, values: TemplateInputValues) {
  return template.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (_, key: string) => values[key] || "");
}
