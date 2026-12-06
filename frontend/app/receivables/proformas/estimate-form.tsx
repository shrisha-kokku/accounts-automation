"use client";

import { useState, type FormEvent } from "react";

type Line = { id: string; description: string; quantity: string; unit_price: string };
type Estimate = { line_subtotals: string[]; subtotal: string };
type Preview = { customer: string; reference: string; billingDate: string; estimate: Estimate };

const firstLine: Line = { id: "first", description: "", quantity: "", unit_price: "" };
const decimalPattern = "[0-9]{1,14}([.][0-9]{1,4})?";

export default function EstimateForm() {
  const [lines, setLines] = useState([firstLine]);
  const [preview, setPreview] = useState<Preview>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function updateLine(id: string, field: "description" | "quantity" | "unit_price", value: string) {
    setLines((current) => current.map((line) => line.id === id ? { ...line, [field]: value } : line));
  }

  async function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const customer = String(data.get("customer")).trim();
    const reference = String(data.get("reference")).trim();
    const billingDate = String(data.get("billingDate"));
    setPreview(undefined);
    setError("");
    if (!customer || !reference) {
      setError("Enter a sample customer name and contract reference.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/proforma-estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: lines.map(({ description, quantity, unit_price }) => ({
          description, quantity, unit_price,
        })) }),
      });
      if (!response.ok) {
        setError(response.status === 422
          ? "Check the line items. Quantity must be positive and amounts must fit the supported precision."
          : "The estimate service is unavailable. Try again.");
        return;
      }
      const estimate: Estimate = await response.json();
      setPreview({ customer, reference, billingDate, estimate });
    } catch {
      setError("Couldn't reach the estimate service. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="estimate-title">
      <h2 id="estimate-title">Try a proforma estimate</h2>
      <p className="description">Use fictional details. The estimate excludes tax and is temporary.</p>
      <form onSubmit={calculate} onChange={() => { setPreview(undefined); setError(""); }}>
        <fieldset disabled={busy}>
          <legend className="visually-hidden">Proforma inputs</legend>
          <div className="input-grid">
            <label>Customer name<input name="customer" required maxLength={150} /></label>
            <label>Contract reference<input name="reference" required maxLength={80} /></label>
            <label>Billing date<input name="billingDate" type="date" required /></label>
          </div>
          {lines.map((line, index) => (
            <fieldset className="line-fields" key={line.id}>
              <legend>Line {index + 1}</legend>
              <div className="input-grid">
                <label>Description<input required maxLength={250} value={line.description} onChange={(e) => updateLine(line.id, "description", e.target.value)} /></label>
                <label>Quantity<input required inputMode="decimal" pattern={decimalPattern} value={line.quantity} onChange={(e) => updateLine(line.id, "quantity", e.target.value)} /></label>
                <label>Unit price<input required inputMode="decimal" pattern={decimalPattern} value={line.unit_price} onChange={(e) => updateLine(line.id, "unit_price", e.target.value)} /></label>
              </div>
              {lines.length > 1 && (
                <button type="button" className="secondary" onClick={() => {
                  setLines((current) => current.filter((item) => item.id !== line.id));
                  setPreview(undefined);
                  setError("");
                }}>Remove line {index + 1}</button>
              )}
            </fieldset>
          ))}
          <div className="form-actions">
            <button type="button" className="secondary" disabled={lines.length >= 100} onClick={() => {
              const line = { ...firstLine, id: crypto.randomUUID() };
              setLines((current) => [...current, line]);
              setPreview(undefined);
              setError("");
            }}>Add line</button>
            <button type="submit">{busy ? "Calculating…" : "Calculate estimate"}</button>
          </div>
        </fieldset>
      </form>
      {error && <p role="alert" className="form-result">{error}</p>}
      {preview && (
        <div className="form-result" role="status">
          <strong>Pre-tax subtotal {preview.estimate.subtotal}</strong>
          <p>{preview.customer} · {preview.reference} · {preview.billingDate}</p>
          <p>Finance approval is required before an official proforma PDF can be generated.</p>
        </div>
      )}
    </section>
  );
}
