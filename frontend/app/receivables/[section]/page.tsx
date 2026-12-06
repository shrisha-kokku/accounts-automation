import { notFound } from "next/navigation";
import { receivablesPages } from "../navigation";

export const dynamicParams = false;

export function generateStaticParams() {
  return receivablesPages.filter(({ slug }) => slug && slug !== "proformas").map(({ slug }) => ({ section: slug }));
}

export default async function ReceivablesSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (section === "customers" || section === "contracts" || section === "billing-schedules") return null;
  if (section !== "tax-invoices" && section !== "collections") notFound();
  return <section className="panel"><h2>Planned</h2></section>;
}
