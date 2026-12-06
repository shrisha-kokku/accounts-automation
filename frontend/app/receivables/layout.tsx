"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { receivablesPages, receivablesPath } from "./navigation";
import DemoWorkspace, { type Section } from "./proformas/workspace";

const workingPages: Record<string, Section> = {
  "": "Overview",
  customers: "Customers",
  contracts: "Contracts",
  "billing-schedules": "Billing Schedules",
  proformas: "Proformas",
};

export default function ReceivablesLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const page = receivablesPages.find(({ slug }) => pathname === receivablesPath(slug));
  const signingIn = pathname === "/receivables/sign-in";

  return (
    <>
      <header className="topbar"><span>Receivables</span><span className="preview-label">Development preview</span></header>
      <div className="content">
        {page && <><h1>{page.slug ? page.title : "Receivables overview"}</h1><p className="description">{page.description}</p></>}
        <DemoWorkspace section={page ? workingPages[page.slug] : undefined} signingIn={signingIn} />
        {children}
      </div>
    </>
  );
}
