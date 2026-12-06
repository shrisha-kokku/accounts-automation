"use client";

import { useRef, useState, type FormEvent } from "react";
import type { Customer } from "../customers/customer-directory";
import { accountLabel } from "../demo-accounts";

export type Contract = {
  id: string;
  customer_id: string;
  reference: string;
  description: string | null;
  starts_on: string | null;
  ends_on: string | null;
  currency: string | null;
  agreed_amount: string | null;
  status: "Pending review" | "Approved" | "Returned" | "Legacy";
  prepared_by: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
};

type DirectoryProps = {
  contracts: Contract[];
  customers: Customer[];
  username: string;
  canReview: boolean;
  busy: boolean;
  error: string;
  clearError: () => void;
  submit: (path: string, success: string) => (event: FormEvent<HTMLFormElement>) => Promise<void>;
  save: (path: string, data: Record<string, unknown>, success: string) => Promise<boolean>;
};

function AgreementFields({ customers, contract }: { customers: Customer[]; contract?: Contract }) {
  const choices = contract ? customers.filter((customer) => customer.id === contract.customer_id) : customers;
  return (
    <>
      <label>Customer<select name="customer_id" required defaultValue={contract?.customer_id ?? ""}>
        <option value="">Select an approved customer</option>
        {choices.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
      </select></label>
      <label>Contract reference<input name="reference" required maxLength={80} defaultValue={contract?.reference} /></label>
      <label>Start date<input type="date" name="starts_on" required defaultValue={contract?.starts_on ?? ""} /></label>
      <label>End date<input type="date" name="ends_on" required defaultValue={contract?.ends_on ?? ""} /></label>
      <label>Currency code<input name="currency" required pattern="[A-Za-z]{3}" maxLength={3} defaultValue={contract?.currency ?? ""} /></label>
      <label>Agreed amount<input name="agreed_amount" inputMode="decimal" required pattern="[0-9]{1,14}([.][0-9]{1,4})?" defaultValue={contract?.agreed_amount ?? ""} /></label>
      <label className="customer-address">Service description<textarea name="description" required maxLength={250} rows={2} defaultValue={contract?.description ?? ""} /></label>
    </>
  );
}

const statusLabels: Record<Contract["status"], string> = {
  "Pending review": "Pending review",
  Approved: "Approved",
  Returned: "Returned",
  Legacy: "Review needed",
};

export default function ContractDirectory({
  contracts, customers, username, canReview, busy, error, clearError, submit, save,
}: DirectoryProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState("");
  const approvedCustomers = customers.filter((customer) => customer.status === "Approved");
  const customerNames = new Map(customers.map((customer) => [customer.id, customer.name]));
  const matching = contracts.filter((contract) =>
    [contract.reference, customerNames.get(contract.customer_id), statusLabels[contract.status]]
      .some((value) => value?.toLowerCase().includes(query.trim().toLowerCase())));

  async function addContract(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (await save("contracts", data, "Contract sent to Finance for review.")) {
      setQuery(String(data.reference).trim());
      dialog.current?.close();
    }
  }

  return (
    <section className="customer-directory" aria-labelledby="contract-directory">
      <header className="customer-toolbar">
        <div><h3 id="contract-directory">Contract directory</h3><p className="description">{contracts.length} {contracts.length === 1 ? "contract" : "contracts"}</p></div>
        {!canReview && <button type="button" disabled={busy || !approvedCustomers.length} onClick={() => {
          clearError();
          form.current?.reset();
          dialog.current?.showModal();
        }}>+ Add contract</button>}
      </header>
      {!canReview && !approvedCustomers.length && <p className="description">Add and approve a customer before registering a contract.</p>}
      {!canReview && (
        <dialog ref={dialog} className="customer-dialog" aria-labelledby="add-contract-title"
          onCancel={(event) => { if (busy) event.preventDefault(); }}>
          <h2 id="add-contract-title">Add contract</h2>
          <p className="description">Finance reviews the agreement before billing can be scheduled.</p>
          <form ref={form} onSubmit={addContract} onChange={clearError}>
            <fieldset disabled={busy} className="input-grid"><AgreementFields customers={approvedCustomers} /></fieldset>
            {error && <p className="form-result" role="alert">{error}</p>}
            <div className="form-actions customer-dialog-actions">
              <button type="button" className="secondary" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</button>
              <button type="submit" disabled={busy}>{busy ? "Saving…" : "Save and send for review"}</button>
            </div>
          </form>
        </dialog>
      )}
      <div className="input-grid customer-filters">
        <label>Search contracts<input type="search" placeholder="Reference, customer, or status" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
      </div>
      <ul className="record-list customer-records">
        {matching.map((contract) => (
          <li key={contract.id}>
            <div className="customer-row-heading">
              <div><strong>{contract.reference}</strong><p className="description">{customerNames.get(contract.customer_id)}</p></div>
              <span className="customer-status" data-status={contract.status}>{statusLabels[contract.status]}</span>
            </div>
            {contract.description && <p>{contract.description}</p>}
            {contract.currency && <p className="description">{contract.currency} {contract.agreed_amount} · {contract.starts_on} to {contract.ends_on}</p>}
            {contract.reviewed_by && contract.reviewed_at && <p className="description">Reviewed by {accountLabel(contract.reviewed_by)} · {new Date(contract.reviewed_at).toLocaleString()}</p>}
            {contract.review_note && <p>Finance feedback: {contract.review_note}</p>}
            {canReview && contract.status === "Pending review" && <>
              <button type="button" disabled={busy} onClick={() => save(`contracts/${contract.id}/approve`, {}, "Contract approved.")}>Approve contract</button>
              <details>
                <summary>Return for correction</summary>
                <form onSubmit={submit(`contracts/${contract.id}/return`, "Contract returned for correction.")}>
                  <fieldset disabled={busy} className="input-grid">
                    <label>Reason<textarea name="reason" required maxLength={500} rows={2} /></label>
                    <button>Return contract</button>
                  </fieldset>
                </form>
              </details>
            </>}
            {!canReview && (contract.status === "Legacy" || (contract.status === "Returned" && contract.prepared_by === username)) && (
              approvedCustomers.some(({ id }) => id === contract.customer_id) ? (
                <details>
                  <summary>Update and send for review</summary>
                  <form onSubmit={submit(`contracts/${contract.id}/resubmit`, "Contract sent to Finance for review.")}>
                    <fieldset disabled={busy} className="input-grid">
                      <AgreementFields customers={approvedCustomers} contract={contract} />
                      <button>Send for review</button>
                    </fieldset>
                  </form>
                </details>
              ) : <p className="description">Approve the linked customer before submitting this contract.</p>
            )}
          </li>
        ))}
      </ul>
      {!matching.length && <p className="description customer-empty">{query ? "No contracts match your search." : "No contracts yet."}</p>}
    </section>
  );
}
