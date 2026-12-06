# Amaavigo Finance

The first module is Receivables. The local demo implements a linked workflow from customer registration through proforma approval, based on Accounting AI Blueprint V3.

## Run locally on Windows

Start the Python API from the repository root.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
powershell -NoProfile -ExecutionPolicy Bypass -File backend/run-demo.ps1
```

The demo runner uses `FINANCE_DATABASE_URL` if set. Otherwise, on the configured development machine it connects to the workspace-local PostgreSQL instance on port `55432`. To restart that instance after a reboot, run `pg_ctl -D .finance-postgres/data -l .finance-postgres/server.log -o '-h 127.0.0.1 -p 55432' -w start` from the repository root.

For Neon, set `FINANCE_DATABASE_URL` in the backend terminal to the connection string for a dedicated development database or branch. Keep its TLS options and credentials intact. The runner applies Alembic migrations before starting the API. Keep the URL out of source control and client-side configuration.

In a second terminal, start the frontend.

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Open the proforma workspace at `http://localhost:3000` and check the API at `http://127.0.0.1:8000/health`.

## Demo walkthrough

1. Use the `preparer` credentials printed at startup. Enter a fictional customer name, reference, billing address, and credit period. Send the profile for review.
2. Switch to `reviewer` and open **Customers**. Approve the profile, or return it with a reason for the preparer to correct and resubmit.
3. Switch back to `preparer` and register a sample contract reference for the approved customer.
4. After Finance approves the contract, schedule a billing event within its dates. Try quantity `2` and unit price `1250.50`.
5. For an event due today, enable automatic proforma preparation and open **Proformas**. The Python job prepares and queues one draft for Finance. Events with the option left off can still be prepared manually.
6. Switch to the `reviewer` role and approve it. The proforma shows the approving user and timestamp.
7. Switch to `other-preparer` to see a separate workspace.

## Code layout and boundaries

- `backend/app/receivables/api.py` contains the versioned HTTP routes. `schemas.py` validates API payloads, `service.py` enforces workflow rules, and `storage.py` defines the SQL data model.
- `frontend/app/receivables/proformas/` contains the Receivables demo screens. The Next.js proxy under `frontend/app/api/v1/` forwards supported business requests to FastAPI.
- Business routes use `/api/v1`. This prefix leaves room for a future incompatible API version while existing clients can keep using v1. The FastAPI API documentation is at `http://127.0.0.1:8000/docs`.
- Local demo data persists in PostgreSQL. The earlier `finance-demo.db` file is a retained SQLite copy. Demo credentials rotate at startup. Demo accounts are enabled only with `FINANCE_DEMO_MODE=1`.
- `FINANCE_DATABASE_URL` selects the SQLAlchemy database connection. The initial Alembic migration was applied to local PostgreSQL. Neon and other engines require separate verification.

The demo supports one workspace per configured account, contract approval, one line per billing event, and a provisional pre-tax subtotal. The demo runner enables the Python scheduler in the API process. It checks due events every five seconds using Asia/Kolkata time by default. Override these settings with `FINANCE_BILLING_POLL_SECONDS` and `FINANCE_BILLING_TIME_ZONE`. The scheduler works while the API is running and catches up with eligible past-due events after restart.

Production sign-in, legal-entity access, approved tax rules, direct PDF generation, correction of returned proformas, and Tally integration are separate work.
