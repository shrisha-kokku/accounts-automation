from html import escape

from backend.app.receivables.storage import BillingEvent, Contract, Customer, Proforma


def render_proforma(proforma: Proforma, event: BillingEvent, contract: Contract, customer: Customer) -> str:
    fields = (
        ("Reference", proforma.id),
        ("Customer", customer.name),
        ("Contract", contract.reference),
        ("Billing date", event.due_date.isoformat()),
        ("Approved by", proforma.reviewed_by),
        ("Approved at", proforma.reviewed_at),
    )
    details = "".join(
        f"<dt>{label}</dt><dd>{escape(str(value))}</dd>" for label, value in fields
    )
    cells = "".join(
        f"<td>{escape(value)}</td>"
        for value in (event.description, event.quantity, event.unit_price, proforma.subtotal)
    )
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Proforma Invoice</title>
  <style>
    body {{ margin: 2rem auto; padding: 0 1rem; max-width: 48rem; font: 1rem/1.5 system-ui, sans-serif; color: #1b2240; }}
    h1 {{ margin-bottom: 0; }}
    dl {{ display: grid; grid-template-columns: max-content 1fr; gap: .35rem 1rem; }}
    dt {{ font-weight: 650; }}
    dd {{ margin: 0; overflow-wrap: anywhere; }}
    table {{ border-collapse: collapse; width: 100%; }}
    th, td {{ border-bottom: 1px solid #d9dcec; padding: .5rem; text-align: right; overflow-wrap: anywhere; }}
    th:first-child, td:first-child {{ text-align: left; }}
    th {{ background: #eeebff; }}
  </style>
</head>
<body>
  <main>
    <h1>Proforma Invoice</h1>
    <p>Demo document · Pre-tax estimate</p>
    <dl>{details}</dl>
    <table>
      <thead><tr><th>Description</th><th>Quantity</th><th>Unit price</th><th>Subtotal</th></tr></thead>
      <tbody><tr>{cells}</tr></tbody>
    </table>
    <p><strong>Pre-tax subtotal: {escape(proforma.subtotal)}</strong></p>
    <p>For preliminary billing only.</p>
  </main>
</body>
</html>"""
