export const receivablesPages = [
  { slug: "", title: "Overview", description: "See what customers owe and what needs follow-up." },
  { slug: "customers", title: "Customers", description: "View and register customers in your workspace." },
  { slug: "contracts", title: "Contracts", description: "Record customer agreements and send them to Finance before scheduling billing." },
  { slug: "billing-schedules", title: "Billing Schedule", description: "Schedule a billing event from a customer contract." },
  { slug: "proformas", title: "Proformas", description: "Prepare proformas from billing events and send them to Finance for approval." },
  { slug: "tax-invoices", title: "Tax Invoices", description: "Review and manage issued customer invoices." },
  { slug: "collections", title: "Receipts & Collections", description: "Record money received and track outstanding payments." },
] as const;

export function receivablesPath(slug: string) {
  return slug ? `/receivables/${slug}` : "/receivables";
}
