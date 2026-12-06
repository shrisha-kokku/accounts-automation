"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CustomerDirectory, { type Customer } from "../customers/customer-directory";
import ContractDirectory, { type Contract } from "../contracts/contract-directory";
import { accountLabel, demoAccounts } from "../demo-accounts";
import Overview from "../overview";

type BillingEvent = { id: string; contract_id: string; due_date: string; description: string; automatic_proforma: boolean };
type Proforma = {
  id: string; billing_event_id: string; subtotal: string; status: string;
  prepared_by: string; reviewed_by: string | null; reviewed_at: string | null;
  review_note: string | null;
};
export type Workspace = {
  workspace: string; can_review: boolean; customers: Customer[]; contracts: Contract[];
  billing_events: BillingEvent[]; proformas: Proforma[];
};

const sections = ["Overview", "Customers", "Contracts", "Billing Schedules", "Proformas"] as const;
export type Section = typeof sections[number];

async function request<T>(path: string, authorization: string, data?: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
  const response = await fetch("/api/v1/" + path, {
    method: data ? "POST" : "GET",
    headers: { Authorization: authorization, "Content-Type": "application/json" },
    body: data ? JSON.stringify(data) : undefined,
    signal,
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(typeof result.detail === "string" ? result.detail : "Check the form fields and try again.");
  }
  return result;
}

export default function DemoWorkspace({ section, signingIn }: { section?: Section; signingIn: boolean }) {
  const router = useRouter();
  const [workspace, setWorkspace] = useState<Workspace>();
  const [authorization, setAuthorization] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authorization || busy || !section || !["Overview", "Billing Schedules", "Proformas"].includes(section)) return;
    const controller = new AbortController();
    let timer: number;
    async function refresh() {
      try {
        const refreshed = await request<Workspace>("workspace", authorization, undefined, controller.signal);
        if (!controller.signal.aborted) setWorkspace(refreshed);
      } catch {
        // Keep the last displayed data while the next refresh retries.
      }
      if (!controller.signal.aborted) timer = window.setTimeout(refresh, 5000);
    }
    void refresh();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [authorization, busy, section]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const user = String(form.get("username"));
    const key = String(form.get("password"));
    setBusy(true);
    setError("");
    try {
      const credentials = "Basic " + btoa(user + ":" + key);
      const data = await request<Workspace>("workspace", credentials);
      setAuthorization(credentials);
      setUsername(user);
      setWorkspace(data);
      router.replace(data.can_review ? "/receivables/proformas" : "/receivables/customers");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function save(path: string, data: Record<string, unknown>, success: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await request(path, authorization, data);
      setMessage(success);
      setWorkspace(await request<Workspace>("workspace", authorization));
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save this change.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function printProforma(record: Proforma) {
    const preview = window.open("", "_blank");
    if (!preview) {
      setError("Allow pop-ups to open the print preview.");
      return;
    }
    preview.opener = null;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/proformas/${record.id}/print`, {
        headers: { Authorization: authorization },
      });
      if (!response.ok || !response.headers.get("Content-Type")?.startsWith("text/html")) {
        throw new Error("Print preview unavailable.");
      }
      const html = await response.text();
      if (!preview.closed) {
        preview.document.open();
        preview.document.write(html);
        preview.document.close();
        preview.focus();
        preview.print();
      }
    } catch {
      preview.close();
      setError("Could not open the approved proforma. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(path: string, success: string) {
    return async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const values = Object.fromEntries(data);
      const payload = path === "billing-events"
        ? { ...values, automatic_proforma: data.has("automatic_proforma") }
        : values;
      if (await save(path, payload, success)) form.reset();
    };
  }

  function switchAccount() {
    setWorkspace(undefined);
    setAuthorization("");
    setUsername("");
    setMessage("");
    setError("");
    router.push("/receivables/sign-in");
  }

  const feedback = <>
    {error && <p role="alert" className="form-result">{error}</p>}
    {message && <p role="status" className="form-result">{message}</p>}
  </>;

  if (signingIn && !workspace) return (
    <section className="panel">
      <h1>Sign in</h1>
      <p className="description">Use a local demo account to open your workspace.</p>
      <form onSubmit={signIn}>
        <fieldset disabled={busy}>
          <div className="input-grid">
            <label>Account<select name="username">{demoAccounts.map((account) => (
              <option key={account.username} value={account.username}>{account.label}</option>
            ))}</select></label>
            <label>Demo password<input name="password" type="password" autoComplete="current-password" required /></label>
          </div>
          <div className="form-actions"><button type="submit">Sign in</button></div>
        </fieldset>
      </form>
      {feedback}
    </section>
  );

  if (!section) return null;

  if (section === "Overview") {
    return <Overview workspace={workspace} account={accountLabel(username)} onSwitchAccount={switchAccount} />;
  }

  if (!workspace) return <Link className="inline-action" href="/receivables/sign-in">Sign in to open this workspace →</Link>;

  return (
    <section className="panel">
      <div className="demo-header">
        <div><h2>Workspace {workspace.workspace}</h2><p className="description">{accountLabel(username)}</p></div>
        <button type="button" className="secondary" disabled={busy} onClick={switchAccount}>Switch account</button>
      </div>
      {feedback}
      {section === "Customers" && (
        <CustomerDirectory customers={workspace.customers} username={username} canReview={workspace.can_review}
          busy={busy} submit={submit} save={save} error={error} clearError={() => setError("")} />
      )}
      {section === "Contracts" && (
        <ContractDirectory contracts={workspace.contracts} customers={workspace.customers} username={username}
          canReview={workspace.can_review} busy={busy} error={error} clearError={() => setError("")}
          submit={submit} save={save} />
      )}
      {section === "Billing Schedules" && <>
        {!workspace.can_review && <form onSubmit={submit("billing-events", "Billing event saved.")}>
          <fieldset disabled={busy} className="input-grid">
            <label>Contract<select name="contract_id" required defaultValue=""><option value="">Select an approved contract</option>{workspace.contracts.filter((row) => row.status === "Approved").map((row) => <option key={row.id} value={row.id}>{row.reference}</option>)}</select></label>
            <label>Billing date<input name="due_date" type="date" required /></label>
            <label>Description<input name="description" required maxLength={250} /></label>
            <label>Quantity<input name="quantity" inputMode="decimal" required /></label>
            <label>Unit price<input name="unit_price" inputMode="decimal" required /></label>
            <label className="billing-automation-option"><input name="automatic_proforma" type="checkbox" />Prepare and send a proforma for Finance review on the billing date</label>
            <button disabled={!workspace.contracts.some((row) => row.status === "Approved")}>Save billing event</button>
          </fieldset>
        </form>}
        <ul className="record-list">{workspace.billing_events.map((row) => {
          const proforma = workspace.proformas.find((item) => item.billing_event_id === row.id);
          return <li key={row.id}><strong>{row.description}</strong><p className="description">
            {row.due_date} · {proforma ? `Proforma: ${proforma.status}` : row.automatic_proforma ? "Automatic preparation scheduled" : "Manual preparation"}
          </p></li>;
        })}</ul>
        {!workspace.billing_events.length && <p className="description">No billing events yet.</p>}
      </>}
      {section === "Proformas" && <>
        {!workspace.can_review && <form onSubmit={submit("proformas", "Proforma draft prepared.")}>
          <fieldset disabled={busy} className="input-grid">
            <label>Billing event<select name="billing_event_id" required defaultValue=""><option value="">Select manual billing event</option>{workspace.billing_events.filter((row) => !row.automatic_proforma && !workspace.proformas.some((draft) => draft.billing_event_id === row.id)).map((row) => <option key={row.id} value={row.id}>{row.description} · {row.due_date}</option>)}</select></label>
            <button>Prepare draft</button>
          </fieldset>
        </form>}
        <ul className="record-list">{workspace.proformas.map((row) => (
          <li key={row.id}>
            <strong>{workspace.billing_events.find((event) => event.id === row.billing_event_id)?.description}</strong>
            <p>{row.status} · Pre-tax subtotal {row.subtotal}</p>
            <p className="description">{row.prepared_by === "billing-worker" ? "Prepared automatically" : "Prepared by " + accountLabel(row.prepared_by)}{row.reviewed_by && row.reviewed_at ? " · Reviewed by " + accountLabel(row.reviewed_by) + " · " + new Date(row.reviewed_at).toLocaleString() : ""}</p>
            {row.review_note && <p>Finance feedback: {row.review_note}</p>}
            {row.status === "Approved" && <button type="button" className="secondary" disabled={busy} onClick={() => printProforma(row)}>Print / Save as PDF</button>}
            {(workspace.can_review && row.status === "Pending approval") && <button disabled={busy} onClick={() => save("proformas/" + row.id + "/approve", {}, "Proforma approved.")}>Approve</button>}
            {workspace.can_review && row.status === "Pending approval" && (
              <details>
                <summary>Return for correction</summary>
                <form onSubmit={submit(`proformas/${row.id}/return`, "Proforma returned for correction.")}>
                  <fieldset disabled={busy} className="input-grid">
                    <label>Reason<textarea name="reason" required maxLength={500} rows={2} /></label>
                    <button>Return proforma</button>
                  </fieldset>
                </form>
              </details>
            )}
            {(!workspace.can_review && row.status === "Draft" && row.prepared_by === username) && <button disabled={busy} onClick={() => save("proformas/" + row.id + "/submit", {}, "Submitted to Finance.")}>Submit to Finance</button>}
          </li>
        ))}</ul>
        {!workspace.proformas.length && <p className="description">No proformas yet.</p>}
      </>}
    </section>
  );
}
