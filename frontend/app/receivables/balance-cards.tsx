"use client";

import { useState } from "react";
import sample from "./fixtures/balance-sample.json";

const sampleAmounts = sample.invoices.reduce((totals, invoice) => {
  const balance = Math.max(0, invoice.amountMinor - invoice.receivedMinor);
  totals.outstanding += balance;
  if (invoice.dueDate < sample.asOf) totals.overdue += balance;
  if (invoice.dueDate === sample.asOf) totals.dueToday += balance;
  return totals;
}, { outstanding: 0, overdue: 0, dueToday: 0 });

const formatCurrency = new Intl.NumberFormat("en-IN", { style: "currency", currency: sample.currency });
const formatDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });

const metrics = [
  { key: "outstanding", label: "Outstanding", description: "Total customers still owe across unpaid invoices." },
  { key: "dueToday", label: "Due today", description: "Unpaid amounts due on the selected date." },
  { key: "overdue", label: "Overdue", description: "Unpaid amounts past their due date." },
] as const;

export default function BalanceCards() {
  const [showSample, setShowSample] = useState(false);

  return (
    <section className="overview-money" aria-labelledby="balance-title">
      <header className="overview-section-head">
        <div>
          <h2 id="balance-title">Customer balances</h2>
          <p className="description" aria-live="polite">{showSample
            ? `Sample data · As of ${formatDate.format(new Date(sample.asOf))}`
            : "Live amounts will appear after invoice issuance and receipt allocation are available."}</p>
        </div>
        <button type="button" className="balance-toggle" aria-pressed={showSample}
          onClick={() => setShowSample((visible) => !visible)}>
          {showSample ? "Hide sample balances" : "Show sample balances"}
        </button>
      </header>
      <dl className="overview-metrics balance-metrics" aria-label={showSample ? "Sample customer balances" : "Customer balances"}>
        {metrics.map(({ key, label, description }) => (
          <div className="overview-metric balance-metric" data-metric={key} key={key}>
            <dt className="overview-metric-label">{label}</dt>
            <dd><strong>{showSample ? formatCurrency.format(sampleAmounts[key] / 100) : "—"}</strong></dd>
            <dd className="description">{description}</dd>
          </div>
        ))}
      </dl>
      {showSample && (
        <section className="panel overview-activity" aria-label="Sample invoice balances">
          <h2>What makes up these balances</h2>
          <div className="overview-table-scroll">
            <table className="overview-table">
              <thead><tr><th scope="col">Customer</th><th scope="col">Due date</th><th scope="col">Invoice total</th><th scope="col">Received</th><th scope="col">Still due</th></tr></thead>
              <tbody>{sample.invoices.map((invoice) => (
                <tr key={invoice.reference}>
                  <th scope="row">{invoice.customer}</th>
                  <td><time dateTime={invoice.dueDate}>{formatDate.format(new Date(invoice.dueDate))}</time></td>
                  <td>{formatCurrency.format(invoice.amountMinor / 100)}</td>
                  <td>{formatCurrency.format(invoice.receivedMinor / 100)}</td>
                  <td>{formatCurrency.format(Math.max(0, invoice.amountMinor - invoice.receivedMinor) / 100)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}
    </section>
  );
}
