"use client";

import { useRef, useState, type FormEvent } from "react";
import { accountLabel } from "../demo-accounts";

export type Customer = {
  id: string;
  name: string;
  reference: string | null;
  billing_address: string | null;
  credit_days: number | null;
  status: "Pending review" | "Approved" | "Returned" | "Legacy";
  prepared_by: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
};

type DirectoryProps = {
  customers: Customer[];
  busy: boolean;
  canReview: boolean;
  username: string;
  error: string;
  clearError: () => void;
  submit: (path: string, success: string) => (event: FormEvent<HTMLFormElement>) => Promise<void>;
  save: (path: string, data: Record<string, unknown>, success: string) => Promise<boolean>;
};

function CustomerFields({ customer }: { customer?: Customer }) {
  return (
    <>
      <label>Legal name<input name="name" required maxLength={150} defaultValue={customer?.name} /></label>
      <label>Customer reference<input name="reference" required maxLength={80} defaultValue={customer?.reference ?? ""} /></label>
      <label>Credit period (days)<input name="credit_days" type="number" min={0} step={1} required defaultValue={customer?.credit_days ?? ""} /></label>
      <label className="customer-address">Billing address<textarea name="billing_address" required maxLength={500} rows={2} defaultValue={customer?.billing_address ?? ""} /></label>
    </>
  );
}

const statusLabels: Record<Customer["status"], string> = {
  "Pending review": "Pending review",
  Approved: "Approved",
  Returned: "Returned",
  Legacy: "Review needed",
};

export default function CustomerDirectory({ customers, busy, canReview, username, submit, save, error, clearError }: DirectoryProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const addForm = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Customer["status"] | "">("");
  const search = query.trim().toLowerCase();
  const matching = customers.filter((customer) => (!status || customer.status === status) && [customer.name, customer.reference, statusLabels[customer.status]].some(
    (value) => value?.toLowerCase().includes(search),
  ));

  async function addCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (await save("customers", data, "Customer sent to Finance for review.")) {
      setQuery(String(data.reference).trim());
      setStatus("");
      dialog.current?.close();
    }
  }

  return (
    <section className="customer-directory" aria-labelledby="customer-directory-heading">
      <header className="customer-toolbar">
        <div>
          <h3 id="customer-directory-heading">Customer directory</h3>
          <p className="description">{customers.length} {customers.length === 1 ? "customer" : "customers"}</p>
        </div>
        {!canReview && <button type="button" disabled={busy} onClick={() => {
          clearError();
          addForm.current?.reset();
          dialog.current?.showModal();
        }}>+ Add customer</button>}
      </header>
      {!canReview && (
        <dialog ref={dialog} className="customer-dialog" aria-labelledby="add-customer-title"
          onCancel={(event) => { if (busy) event.preventDefault(); }}>
          <h2 id="add-customer-title">Add customer</h2>
          <p className="description">Finance reviews these details before the customer can be used in a new contract.</p>
          <form ref={addForm} onSubmit={addCustomer} onChange={clearError}>
            <fieldset disabled={busy} className="input-grid">
              <CustomerFields />
            </fieldset>
            {error && <p className="form-result" role="alert">{error}</p>}
            <div className="form-actions customer-dialog-actions">
              <button type="button" className="secondary" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</button>
              <button type="submit" disabled={busy}>{busy ? "Saving…" : "Save and send for review"}</button>
            </div>
          </form>
        </dialog>
      )}
        <div className="input-grid customer-filters">
          <label>Search customers<input type="search" placeholder="Name or reference" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          <label>Status<select value={status} onChange={(event) => setStatus(event.target.value as Customer["status"] | "")}>
            <option value="">All statuses</option>
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
        </div>
        <ul className="record-list customer-records">
          {matching.map((customer) => (
            <li key={customer.id}>
              <div className="customer-row-heading">
                <div><strong>{customer.name}</strong>{customer.reference && <p className="description">{customer.reference}</p>}</div>
                <span className="customer-status" data-status={customer.status}>{statusLabels[customer.status]}</span>
              </div>
              {customer.billing_address && <p className="description">{customer.billing_address}</p>}
              {customer.credit_days !== null && <p className="description">Credit period: {customer.credit_days} days</p>}
              {customer.reviewed_by && customer.reviewed_at && <p className="description">Reviewed by {accountLabel(customer.reviewed_by)} · {new Date(customer.reviewed_at).toLocaleString()}</p>}
              {customer.review_note && <p>Finance feedback: {customer.review_note}</p>}
              {canReview && customer.status === "Pending review" && (
                <>
                  <button type="button" disabled={busy} onClick={() => save(`customers/${customer.id}/approve`, {}, "Customer approved.")}>Approve customer</button>
                  <details>
                    <summary>Return for correction</summary>
                    <form onSubmit={submit(`customers/${customer.id}/return`, "Customer returned for correction.")}>
                      <fieldset disabled={busy} className="input-grid">
                        <label>Reason<textarea name="reason" required maxLength={500} rows={2} /></label>
                        <button>Return customer</button>
                      </fieldset>
                    </form>
                  </details>
                </>
              )}
              {!canReview && (customer.status === "Legacy" || (customer.status === "Returned" && customer.prepared_by === username)) && (
                <details>
                  <summary>Update and send for review</summary>
                  <form onSubmit={submit(`customers/${customer.id}/resubmit`, "Customer sent to Finance for review.")}>
                    <fieldset disabled={busy} className="input-grid">
                      <CustomerFields customer={customer} />
                      <button>Send for review</button>
                    </fieldset>
                  </form>
                </details>
              )}
            </li>
          ))}
        </ul>
        {!matching.length && <p className="description customer-empty">{search || status ? "No customers match your filters." : "No customers yet."}</p>}
      </section>
  );
}
