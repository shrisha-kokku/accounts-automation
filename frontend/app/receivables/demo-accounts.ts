export const demoAccounts = [
  { username: "preparer", label: "Accounts Executive" },
  { username: "reviewer", label: "Finance Approver" },
  { username: "other-preparer", label: "Accounts Executive · Separate workspace" },
];

export function accountLabel(username: string) {
  return demoAccounts.find((account) => account.username === username)?.label ?? username;
}
