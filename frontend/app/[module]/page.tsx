import { notFound } from "next/navigation";
import { modules } from "../modules";

export const dynamicParams = false;

export function generateStaticParams() {
  return modules.filter(({ slug }) => slug !== "receivables").map(({ slug }) => ({ module: slug }));
}

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const item = modules.find(({ slug }) => slug === module && slug !== "receivables");
  if (!item) notFound();

  return (
    <>
      <header className="topbar"><span>{item.title}</span></header>
      <div className="content">
        <h1>{item.title}</h1>
        <section className="panel planned-panel" aria-labelledby="planned-title">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={item.icon} />
          </svg>
          <h2 id="planned-title">{item.title} is planned</h2>
          <p className="description">{item.description}</p>
        </section>
      </div>
    </>
  );
}
