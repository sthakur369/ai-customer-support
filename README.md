# Customer Support Platform

A full-stack AI customer support agentic system with ML classification, security screening, policy RAG, customer-scoped tools, and a staff case-management dashboard.

Supports both **OpenAI** and **Google Gemini** — you can switch providers easily in `.env`.

---

## Quick Start (Windows PowerShell)

### Requirements
- **Python 3.11+**
- **Node.js 20+** and **npm**
- An **OpenAI API key** or a **Google Gemini API key**

### 1. First-time setup

Open **PowerShell** inside the project folder and run:

```powershell
git clone https://github.com/sthakur369/ai-customer-support.git
cd ai-customer-support

python -m venv myenv
.\myenv\Scripts\Activate.ps1

pip install -r requirements.txt

Copy-Item .env.example .env
```

Now open `.env` in any editor and add **your own** API key for the provider you want:

- **For OpenAI (default):** set `LLM_PROVIDER=openai`, `OPENAI_API_KEY`, and `OPENAI_MODEL`.
- **For Google Gemini:** set `LLM_PROVIDER=gemini`, `GEMINI_API_KEY`, and `GEMINI_MODEL=gemini-3.1-flash-lite`.

*(Never commit or share your real API key. Everything else in `.env` already has working defaults.)*

### 2. Start the Backend (Terminal 1)

```powershell
.\myenv\Scripts\Activate.ps1
uvicorn api:app --host 127.0.0.1 --port 8000 --reload
```

On first startup, the database is seeded automatically, models are loaded, and fresh logs are written to `logs\app.log` (old logs are cleared on every restart).

You can verify the backend at **http://127.0.0.1:8000/health**.

### 3. Start the Frontend (Terminal 2)

Open a **second** PowerShell window inside the project folder and run:

```powershell
cd frontend
npm install
npm run dev
```

*(After the first time, you only need `cd frontend` and `npm run dev`.)*

### 4. Open the App

Visit **http://127.0.0.1:5173** in your browser.

---

## Demo Logins

The login screen includes one-click demo buttons that auto-fill the ID and password.

| Role | ID | Default Password | Notes |
|---|---:|---|---|
| Customer (with orders) | `1` – `10` | `customer123` | View orders, start chats, check history |
| Customer (no orders) | `11` | `customer123` | Tests general support flow without orders |
| Admin | `900001` | `admin123` | Full control: status, priority, category, team, close/reopen, notes |
| Supervisor | `900002` | `supervisor123` | View cases, reply, close case, request/clear human review |

Change the default passwords in `.env` (`DEMO_CUSTOMER_PASSWORD`, `DEMO_ADMIN_PASSWORD`, `DEMO_SUPERVISOR_PASSWORD`) before any public deployment.

---

## How It Works

`Customer chat → ML intent/priority/risk → security & intervention checks → policy RAG when needed → allowlisted customer tools when needed → grounded response or human escalation`.

- **ML Classification:** Predicts customer intent, priority, and escalation risk (supports `huggingface` MuRIL transformer or `traditional_ml`).
- **Security:** Salted password login, hashed/expiring/revocable bearer tokens, IP login rate limiting, input validation, and role-based access control.
- **Policy RAG:** Retrieves grounded excerpts from the support knowledge base so policy answers are accurate and verifiable.
- **Customer Tools:** Read-only order, payment, and shipment lookups plus idempotent refund-request creation (never moves money or executes bank refunds).
- **Staff Portal:** Separate **Admin** and **Supervisor** workspaces with live search, dropdown filters, sortable columns, pagination, resizable ticket detail panel, and internal resolution notes.

---

## Automated Tests

Run all automated checks from PowerShell:

```powershell
.\myenv\Scripts\Activate.ps1
python tests\run_all_tests.py
```

The runner checks frontend wiring, Vite production build, backend security, RBAC, and database rules, then writes:

- `tests\reports\summary_test_report.md` — quick pass/fail summary.
- `tests\reports\detailed_test_report.md` — detailed check-by-check results.

You can also run `python tests\test_frontend.py` or `python tests\test_backend.py` separately.

---

## New Improvements

Below is a summary of all 32 feedback points and additional improvements made to the platform.

### Feedback Points (1–32)

1. **Staff search finds full name and order ID:** Staff search now matches customer full names and order IDs in addition to ticket numbers and IDs. Extra spaces are trimmed automatically.
2. **Off-topic questions politely declined:** Non-support requests (such as writing poems or general trivia) are politely declined instead of running RAG or tools.
3. **Rejected refunds can be re-requested:** Customers are no longer permanently blocked after a rejected refund; the old rejected record is preserved while allowing a fresh request. Duplicate protection for active and completed refunds remains intact.
4. **Natural yes/no follow-ups and friendlier replies:** Short replies like "yes", "no", or "nahi" are handled cleanly without repeating greetings. Internal diagnostic reasons are hidden from customers and replies stay direct and conversational.
5. **Honest health check:** The health endpoint now pings the active LLM provider, checks the database, ML/DL model, and RAG collection, and reports only `ready` or `not_ready` along with the exact culprit and reason.
6. **Out-of-the-box startup:** Fresh setups automatically seed the database, skip missing policy PDFs gracefully, and default to downloading Hugging Face models if not cached locally.
7. **Fair login rate limiting:** Rate limiting now counts only failed login attempts, clears on successful sign-in, and automatically resets after a short cooldown.
8. **Customers can reply while under review:** Conversations marked `under_review` stay open for customer follow-ups instead of locking the chat box.
9. **Normal refund requests understood:** General English, Hinglish, and Hindi refund requests are accepted while negations and policy-only questions are safely blocked.
10. **Fewer false security blocks:** Tightened SQL-injection screening so normal English phrases with words like "please" or "order" and punctuation are never blocked.
11. **Reopen past conversations:** Customers can open any previous or active conversation directly from their support history table with one click.
12. **One blocked message does not kill the chat:** A single unsafe/blocked message is politely refused while keeping the conversation open for normal questions.
13. **No false completed-refund claims:** Added a safeguard so the assistant never claims money has been transferred or refunded when only a request was created.
14. **Internal system notes hidden from customers:** Customer conversation APIs now strip out internal `system` notes so only appropriate messages are shown.
15. **Immediate human escalation:** Asking for a human agent immediately converts the chat into an official ticket (`under_review`) instead of looping or saying it cannot connect someone.
16. **Graceful handling of unusual numeric input:** Non-ASCII digits like `²` and invalid IDs are cleanly rejected with friendly validation messages instead of server crashes.
17. **Clean error messages:** Unexpected server errors and validation failures now display simple, readable messages without raw HTTP status codes.
18. **Visible success notifications:** Important actions (sign in, sign out, send reply, update ticket, clear filters, close case) now show a subtle bottom-center confirmation toast.
19. **Smarter conversation-close control:** Replaced the early "Resolved" button with a clean **"I'm done, close this conversation"** action inside the chat footer, shown only when awaiting the customer.
20. **General support without an order:** Customers with or without orders can start a **General support** chat, and the staff dashboard shows an **Order** column and filter to distinguish them.
21. **Login survives page refresh:** Each browser tab saves its session securely in tab storage so refreshing keeps you signed in, while separate tabs can run different roles at once.
22. **Closing a case saves review flag updates:** Fixed ticket updates so clearing or setting the human review flag is applied even when closing a case in the same request.
23. **Category and team dropdowns with validation:** Replaced free-text category and team inputs with clean dropdowns backed by strict server-side allowlists.
24. **Priority shows Unset accurately:** Tickets without a priority now display **Unset** in the dropdown instead of pretending to be **Medium**, and stay in sync when switching tickets.
25. **Confirmation prompts on major actions:** Closing a case, resolving a chat, clearing human review, and signing out all ask for confirmation before proceeding.
26. **Cleaner, PII-free logs:** Verbose debug dumps are turned off by default so customer messages and personal details stay out of terminal and log files.
27. **Legacy ID-only session API disabled:** The old passwordless session endpoint is disabled by default so logins always go through authenticated portal sign-in.
28. **Password-protected login:** Added salted `scrypt` password hashing and verification for all customer, Admin, and Supervisor accounts with masked password inputs.
29. **Graceful AI failure fallback:** If the LLM or model service fails during chat, the customer receives a polite fallback message instead of a crash or 500 error.
30. **Legal threats get urgent priority:** Legal-threat messages are escalated immediately and assigned the highest (`urgent`) ticket priority.
31. **No message mix-ups on rapid sends:** Concurrent messages on the same conversation are serialized with a per-conversation lock so replies never overwrite each other.
32. **Native Google Gemini support:** Added official `google-genai` SDK integration alongside OpenAI with `thinking_level="medium"`, controlled purely through `.env` (`LLM_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`).

### Additional Improvements

- **Role permissions corrected:** **Admin** now has full ticket-editing control (status, reopen, priority, category, team, close, review flag, notes), while **Supervisor** can view, reply, close cases, and toggle human review.
- **Redesigned Customer Support History:** Separated **Active requests** at the top, added status filter pills, sortable columns, pagination, visible **Open chat** buttons, and kept order IDs on a single line.
- **Improved Staff Dashboard layout:** The ticket table expands cleanly when no ticket is selected, the right detail panel is mouse-resizable, long diagnostic text wraps cleanly, and **Case actions** sits in a distinct card with a **Save note** button backed by SQLite.
- **Better readability & branding:** Darkened faint text and boosted tiny labels across all screens, renamed `"Northstar Admin"` to **`Admin`**, and replaced the header mark with a cleaner **Customer Support** logo.
- **Automatic inactive chat cleanup:** Temporary chats inactive for 30 minutes are automatically closed on startup and via a background sweep, matching the session timeout.
- **No-order demo customer:** Added demo Customer ID **`11`** (no orders) to test the general support experience directly.
- **Cleaner `.env.example` & code organization:** Organized `.env.example` into 4 clear documented sections, moved safe mid-function Python imports to file tops, and shifted the test runner and reports into `tests\`.
- **Fresh startup log file:** Added `logs\app.log` capturing both server and application operational logs, cleared fresh on every backend startup.
