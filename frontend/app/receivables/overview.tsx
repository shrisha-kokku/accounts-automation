"use client";

import Link from "next/link";
import { useState } from "react";
import type { Workspace } from "./proformas/workspace";
import BalanceCards from "./balance-cards";

type OverviewProps = {
  workspace?: Workspace;
  account?: string;
  onSwitchAccount?: () => void;
};

export default function Overview({ workspace, account, onSwitchAccount }: OverviewProps) {
  const [filter, setFilter] = useState("all");
  const events = new Map(workspace?.billing_events.map((event) => [event.id, event]));
  const proformas = workspace?.proformas ?? [];
  const prepared = new Set(proformas.map((item) => item.billing_event_id));
  const automaticallyScheduled = workspace?.billing_events.filter((event) =>
    event.automatic_proforma && !prepared.has(event.id)).length;
  const metrics = [
    { label: "Awaiting Finance", value: workspace && proformas.filter((item) => item.status === "Pending approval").length, caption: "Proformas waiting for a decision", href: "/receivables/proformas" },
    { label: "Queued for automation", value: automaticallyScheduled, caption: "Billing events with automatic preparation enabled", href: "/receivables/billing-schedules" },
    { label: "Approved proformas", value: workspace && proformas.filter((item) => item.status === "Approved").length, caption: "Proformas cleared for preliminary billing", href: "/receivables/proformas" },
  ];
  const activity = proformas
    .filter((item) => filter === "all" || item.status === filter)
    .sort((first, second) => (events.get(second.billing_event_id)?.due_date ?? "").localeCompare(
      events.get(first.billing_event_id)?.due_date ?? "",
    ));

  return (
    <div className="overview">
      <section className="overview-banner" aria-labelledby="overview-workspace">
        <div>
          <p className="overview-eyebrow">Accounts receivable</p>
          <h2 id="overview-workspace">{workspace ? `Workspace ${workspace.workspace}` : "Billing workspace"}</h2>
          <p>{workspace ? account : "Sign in to see your billing schedule and Finance review queue."}</p>
        </div>
        {workspace ? (
          <button type="button" className="overview-action" onClick={onSwitchAccount}>Switch account</button>
        ) : (
          <Link href="/receivables/sign-in" className="overview-action">Sign in</Link>
        )}
      </section>

      <BalanceCards />

      <section aria-labelledby="billing-workflow-title">
        <div className="overview-section-head"><h2 id="billing-workflow-title">Billing workload</h2></div>
        <div className="overview-metrics">
          {metrics.map(({ label, value, caption, href }) => (
            <Link className="overview-metric" href={href} key={label}>
              <span className="overview-metric-label">{label}<span aria-hidden="true">↗</span></span>
              <strong>{value ?? "—"}</strong>
              <span className="description">{caption}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="panel overview-activity" aria-labelledby="proforma-activity-title">
        <header className="overview-section-head">
          <div><h2 id="proforma-activity-title">Proforma activity</h2><p className="description">Drafts and Finance decisions by billing date.</p></div>
          {workspace && <label>Status <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">All statuses</option>
            <option>Draft</option>
            <option>Pending approval</option>
            <option>Approved</option>
            <option>Returned</option>
          </select></label>}
        </header>
        {activity.length ? (
          <div className="overview-table-scroll">
            <table className="overview-table">
              <thead><tr><th scope="col">Billing item</th><th scope="col">Billing date</th><th scope="col">Status</th><th scope="col">Preparation</th></tr></thead>
              <tbody>{activity.map((item) => {
                const event = events.get(item.billing_event_id);
                return <tr key={item.id}>
                  <th scope="row">{event?.description ?? "Proforma"}</th>
                  <td><time dateTime={event?.due_date}>{event?.due_date ?? "—"}</time></td>
                  <td><span className="customer-status" data-status={item.status}>{item.status}</span></td>
                  <td>{item.prepared_by === "billing-worker" ? "Automatic" : "Manual"}</td>
                </tr>;
              })}</tbody>
            </table>
          </div>
        ) : (
          <p className="overview-empty">{!workspace ? "Sign in to view proforma activity." : filter === "all" ? "No proformas yet." : "No proformas match this status."}</p>
        )}
        {workspace && <Link className="inline-action" href="/receivables/proformas">Open Proformas →</Link>}
      </section>

    </div>
  );
}
