export function PageHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="border-b border-line bg-white">
      <div className="studio-grid mx-auto max-w-7xl px-5 py-10">
        <h1 className="max-w-3xl text-3xl font-semibold tracking-normal text-ink md:text-5xl">
          {title}
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600 md:text-lg">
          {description}
        </p>
      </div>
    </section>
  );
}
