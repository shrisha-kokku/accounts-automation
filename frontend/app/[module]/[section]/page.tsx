import { notFound } from "next/navigation";
import { modules } from "../../modules";
import { plannedSubmodules } from "../../submodules";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.entries(plannedSubmodules).flatMap(([module, pages]) =>
    pages.map(({ slug }) => ({ module, section: slug })),
  );
}

export default async function PlannedSectionPage({ params }: { params: Promise<{ module: string; section: string }> }) {
  const { module, section } = await params;
  const parent = modules.find(({ slug }) => slug === module);
  const page = plannedSubmodules[module]?.find(({ slug }) => slug === section);
  if (!parent || !page) notFound();

  return (
    <>
      <header className="topbar"><span>{parent.title}</span></header>
      <div className="content">
        <h1>{page.title}</h1>
        <section className="panel"><h2>Planned</h2></section>
      </div>
    </>
  );
}
