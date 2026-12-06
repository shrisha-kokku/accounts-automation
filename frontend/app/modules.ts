export const modules = [
  { slug: "receivables", title: "Receivables", icon: "M12 4v11m-4-4 4 4 4-4M5 15v5h14v-5", description: "Customers, billing schedules, proformas, invoices, and collections." },
  { slug: "payables", title: "Payables", icon: "M12 16V5m-4 4 4-4 4 4M5 15v5h14v-5", description: "Suppliers, vendor bills, and payment workflows." },
  { slug: "bookkeeping", title: "Bookkeeping", icon: "M5 4h14v16H5zM9 4v16m3-12h4m-4 4h4", description: "Journals, ledgers, period controls, and corrections." },
  { slug: "banking-reconciliation", title: "Banking & Reconciliation", icon: "m3 9 9-5 9 5M5 10v7m5-7v7m4-7v7m5-7v7M3 20h18", description: "Bank activity, matching, and reconciliation." },
  { slug: "tax-compliance", title: "Tax & Compliance", icon: "M6 3h9l3 3v15H6zM9 10h6m-6 4h6m-6 4h4", description: "Approved tax rules, registers, deadlines, and evidence." },
  { slug: "approvals", title: "Approvals", icon: "M5 5h14v15H5zM9 5V3h6v2m-6 8 2 2 4-4", description: "Finance reviews and approval decisions." },
  { slug: "reports", title: "Reports", icon: "M4 4v16h16M8 16v-4m4 4V7m4 9v-6", description: "Receivables ageing, financial reports, and management reporting." },
  { slug: "integrations", title: "Integrations", icon: "M9 3v5m6-5v5M7 8h10v3a5 5 0 0 1-10 0zm5 8v5", description: "ERP connectors, synchronization, and integration health." },
  { slug: "audit-exceptions", title: "Audit & Exceptions", icon: "M12 8v4m0 4h.01M12 3l9 17H3z", description: "Activity history, exceptions, and resolution tracking." },
  { slug: "settings", title: "Settings", icon: "M4 7h16M4 12h16M4 17h16M8 5v4m8 1v4m-6 1v4", description: "Companies, user access, and finance configuration." },
] as const;
