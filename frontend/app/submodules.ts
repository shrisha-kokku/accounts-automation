export const plannedSubmodules: Record<string, readonly { slug: string; title: string }[]> = {
  payables: [{ slug: "vendors", title: "Vendors" }, { slug: "vendor-bills", title: "Vendor Bills" }, { slug: "payments", title: "Payments" }],
  bookkeeping: [{ slug: "chart-of-accounts", title: "Chart of Accounts" }, { slug: "journals", title: "Journals" }, { slug: "ledgers", title: "Ledgers" }, { slug: "period-close", title: "Period Close" }],
  "banking-reconciliation": [{ slug: "bank-activity", title: "Bank Activity" }, { slug: "reconciliation", title: "Reconciliation" }, { slug: "remittances", title: "Remittances" }],
  "tax-compliance": [{ slug: "tax-rules", title: "Tax Rules" }, { slug: "tax-registers", title: "Tax Registers" }, { slug: "calendar", title: "Compliance Calendar" }],
  approvals: [{ slug: "queue", title: "Review Queue" }, { slug: "history", title: "Decision History" }],
  reports: [{ slug: "ageing", title: "Ageing Reports" }, { slug: "financial-statements", title: "Financial Statements" }],
  integrations: [{ slug: "connections", title: "Connections" }, { slug: "sync-history", title: "Sync History" }],
  "audit-exceptions": [{ slug: "activity", title: "Activity Log" }, { slug: "exceptions", title: "Exception Queue" }],
  settings: [{ slug: "companies", title: "Companies" }, { slug: "users", title: "Users & Roles" }, { slug: "policies", title: "Finance Policies" }],
};
