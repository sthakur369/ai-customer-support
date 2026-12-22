# Customer Support Platform

A full-stack AI customer support agentic system with ML classification, security screening, policy RAG, customer-scoped tools, and a staff case-management dashboard.

Supports both **OpenAI** and **Google Gemini** — you can switch providers easily in `.env`.

---

## Table of Contents

- [Quick Start (Windows PowerShell)](#quick-start-windows-powershell)
  - [Requirements](#requirements)
  - [1. First-time setup](#1-first-time-setup)
  - [2. Start the Backend (Terminal 1)](#2-start-the-backend-terminal-1)
  - [3. Start the Frontend (Terminal 2)](#3-start-the-frontend-terminal-2)
  - [4. Open the App](#4-open-the-app)
- [Demo Logins](#demo-logins)
- [How It Works](#how-it-works)
- [Automated Tests](#automated-tests)
- [⭐ New Improvements (What Changed & How to Test)](#new-improvements-what-changed--how-to-test)
  - [Feedback Points (1–32)](#feedback-points-132)
  - [Additional Improvements](#additional-improvements)
  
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


 > **⚠️ Important:** Adding a valid API key in the `.env` file is mandatory. The application will not work without it properly.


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

You can change the default passwords in `.env` (`DEMO_CUSTOMER_PASSWORD`, `DEMO_ADMIN_PASSWORD`, `DEMO_SUPERVISOR_PASSWORD`).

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

<a id="new-improvements-what-changed--how-to-test"></a>
## ⭐ New Improvements (What Changed & How to Test) ✨

> **🔥 What's New:** Includes **32 resolved feedback points** plus major UI, security, and multi-provider upgrades — each with step-by-step testing instructions.


### Feedback Points (1–32)

1. **Search tickets by customer name or order ID**
   Earlier, staff could only search by a few fields. Now you can type a customer's full name (even with extra spaces) or an order ID like `ORD-1001` directly in the search bar.

   *How to test: Log in as Admin (`900001`), open **All tickets**, type `Aarav Sharma` or `ORD-1001` in the search box, and press **Search**.*

2. **Politely decline off-topic questions**
   If a customer asks something unrelated to support, the assistant politely steers them back instead of making up an answer or searching policy docs.

   *How to test: Log in as Customer (`1`), start a chat, and send `Write me a short poem about cricket`. You should get a polite support-scope reply.*

3. **Allow a new refund request after a rejection**
   Previously, once a refund was marked rejected in the database, the customer stayed blocked from asking again for that order. Now the old rejected record is kept for history while a fresh request is allowed.

   *How to test: Mark a refund row as `rejected` in SQLite (or run `python tests\test_backend.py`), then request a refund for that same order — a new request is created without errors.*

4. **Better yes/no replies and natural tone**
   Short replies like `yes`, `no`, or `nahi` are now understood properly without awkward greetings or robotic third-person wording, and internal reasons are never shown to customers.

   *How to test: Ask `Where is my order ORD-1001?`, then reply `yes` or `no` — the assistant responds naturally and follows up cleanly.*

5. **Accurate system health check**
   The health endpoint now checks the database, ML/DL model, RAG knowledge base, and active AI provider together. It reports only `ready` or `not_ready` and names the exact culprit if anything is down.

   *How to test: Open `http://127.0.0.1:8000/health` in your browser; try with a valid key (`ready`) and with a missing/placeholder key (`not_ready` with `culprit: ["llm"]`).*

6. **Smooth first-time startup**
   A fresh setup no longer crashes when the database is empty or policy PDFs are missing. Missing data is seeded automatically and Hugging Face models download on demand by default.

   *How to test: Start the backend on a clean setup — it starts cleanly without manual database scripts or extra flags.*

7. **Fair login rate limiting**
   Successful logins no longer lock you out after 10 tries. Only failed attempts count, a successful login resets the counter, and blocks automatically lift after 30 seconds.

   *How to test: Enter a wrong password 10 times to trigger the block, wait 30 seconds (or log in correctly before hitting 10), and sign in normally again.*

8. **Keep chatting while a ticket is under review**
   Customers can now send follow-up messages even after a case moves to `under_review`, instead of finding the chat locked.

   *How to test: Escalate a chat so its status becomes **Under review**, then type another message — it sends and appears right inside the same case.*

9. **Natural refund requests are recognized**
   Customers can ask for a refund in normal English, Hinglish, or Hindi without needing exact magic phrasing, while negations (like "I don't want a refund") and policy-only questions are safely ignored.

   *How to test: Start a chat for a paid order and say `Please refund my order` or `mujhe refund chahiye`, then try `I don't want a refund` to confirm it does not create one.*

10. **Stop blocking normal customer messages**
    Tightened the security filter so everyday messages containing words like `please`, `order`, or hyphens never get falsely flagged as attacks.

    *How to test: Send `Please check my order -- ORD-1001` in chat; it answers normally. Then send `' OR 1=1 --` to confirm real attack patterns are still blocked.*

11. **Reopen previous conversations easily**
    Customers can now see and open any past or ongoing chat directly from their support history without hunting for hidden buttons.

    *How to test: Log in as Customer (`1`), go to **My support requests**, and click **Open chat** on any row in **Active requests** or **Your support history**.*

12. **One blocked message does not close the chat**
    If a customer accidentally sends a flagged message, only that message is politely refused — the conversation itself stays open so they can continue normally.

    *How to test: Send `' OR 1=1 --` in chat (it is refused), then immediately send `Where is my order ORD-1001?` — the chat still works.*

13. **Never falsely claim a refund is already completed**
    When only a refund *request* is submitted, the assistant clearly states that no money has been transferred or refunded yet.

    *How to test: Ask for a refund on an eligible order and check the reply — it confirms the request ID and clearly notes that no payout has been made yet.*

14. **Hide internal system messages from customers**
    Internal `system` notes are filtered out of customer APIs so customers only see their own messages, AI replies, and staff replies.

    *How to test: Open any escalated chat as a customer and confirm no internal system notes appear in the message history (or verify via `python tests\test_backend.py`).*

15. **Escalate immediately when a customer asks for a human**
    Asking to speak with a human agent converts the chat straight into an official `NST-...` ticket under review, instead of looping or saying it cannot connect someone.

    *How to test: Start a chat as Customer (`1`) and send `I want to talk to a human agent`. It immediately returns a ticket number and shows up in Admin under **Needs intervention**.*

16. **Reject unusual numeric IDs without crashing**
    Inputs like superscript digits (`²`) or non-numeric characters used to cause server errors. They are now rejected cleanly with a friendly message.

    *How to test: Type `²` or `abc` into the login ID field and submit — you see a polite validation message instead of a crash or 500 error.*

17. **Friendly error messages everywhere**
    Raw errors like `Request failed (422)` are replaced with plain, helpful sentences that make sense to everyday users.

    *How to test: Try submitting invalid input or stopping the backend and clicking an action — the error banner shows a simple, readable message without raw codes.*

18. **Clear confirmation toasts for key actions**
    Important actions now show a subtle green-tinted confirmation message at the bottom center of the screen so users immediately know their action worked.

    *How to test: Sign in, send a reply, update a ticket, clear filters, resolve a chat, and sign out — each shows a bottom-center toast.*

19. **Cleaner way to close a resolved chat**
    The old early "Resolved" button is replaced by **"I'm done, close this conversation"** inside the chat footer, shown only after the assistant answers and is waiting on the customer.

    *How to test: Say `hi` (button stays hidden). Then ask an order question so the status becomes **Awaiting customer** — the green close option appears below the message box.*

20. **General support without needing an order**
    Customers can now start a conversation without linking an order — useful for account or policy questions and for customers with zero orders.

    *How to test: Log in as Customer (`1`), click **Contact customer care → General support**, or log in as no-order Customer (`11`) and click **Contact Support**. In Admin, check the **Order** column (`General`) and the **Order** filter.*

21. **Stay logged in across page refreshes**
    Refreshing the browser tab no longer kicks you back to the login screen, and you can still stay signed in as a Customer in one tab and Admin in another.

    *How to test: Sign in as Admin in Tab 1 and Customer in Tab 2, press `F5` in both — each tab stays logged in to its own account until you sign out or close the tab.*

22. **Closing a case respects the human review flag**
    Previously, updating the human review flag in the same request as closing a case could be ignored. Both now apply reliably together — and closing a case automatically clears **Needs intervention**.

    *How to test: Open a ticket in **Needs intervention** as Admin (`900001`), close it, and refresh **Needs intervention** — it disappears from the active attention list right away.*

23. **Dropdowns for Category and Assigned team**
    Free-text fields allowed typos and random values. Both Admin filters and case controls now use clean dropdown lists backed by strict server validation.

    *How to test: Log in as Admin (`900001`), open **Filters** and any ticket's **Case actions** — **Category** and **Assigned team** are both dropdowns.*

24. **Show Unset when a ticket has no priority**
    Tickets without a priority used to look like **Medium** in the dropdown even though they were empty. They now show **Unset** and stay accurate when switching tickets.

    *How to test: Log in as Admin (`900001`), click a ticket whose **Priority** column shows `—` — the dropdown displays **Unset**. Click a `High` ticket and confirm it switches immediately.*

25. **Confirmation popups on major actions**
    To prevent accidental clicks, closing a case, resolving a chat, clearing human review, and signing out all ask you to confirm first.

    *How to test: Click **Sign out**, **Clear human review**, or close a ticket — a confirmation popup appears and cancelling keeps everything unchanged.*

26. **Clean, privacy-safe logs**
    Customer chat messages and personal details are no longer dumped into terminal or log files by default, keeping logs clean and safe to share.

    *How to test: Send a chat message as Customer (`1`) and check `logs\app.log` — only operational server events appear, not the private message text.*

27. **Passwordless legacy session endpoint disabled**
    The old ID-only session API is turned off by default so nobody can bypass the password-protected login screen.

    *How to test: Send a `POST` request to `http://127.0.0.1:8000/api/session` — it responds with `403`.*

28. **Password-protected sign-in for all accounts**
    All Customer, Admin, and Supervisor accounts now require a hashed password (with masked input) instead of ID-only access.

    *How to test: Enter ID `1` with a wrong password — sign-in is rejected. Click the **Customer 1** demo button (or enter `customer123`) to sign in.*

29. **Polite fallback if the AI service fails**
    If the AI provider times out, runs out of quota, or goes down, the chat shows a polite retry message instead of crashing with a 500 error.

    *How to test: Temporarily set an invalid API key in `.env`, restart, and send a message — you receive a friendly fallback reply instead of an error screen.*

30. **Legal threats get urgent priority**
    Messages threatening legal action or a consumer-court case are escalated right away and marked with **Urgent** priority so staff spot them first.

    *How to test: Start a chat as Customer (`1`) and send `I will file a legal consumer court case against you`. Open Admin (`900001`) — the ticket is escalated with **Urgent** priority.*

31. **No message mix-ups when sending quickly**
    Rapid back-to-back messages on the same chat are processed one at a time in order so replies never overwrite or scramble each other.

    *How to test: Send two quick questions in a row (or run `python tests\test_backend.py`) — both are handled safely in sequence without lost updates.*

32. **Switch between OpenAI and Google Gemini in `.env`**
    You are no longer locked into OpenAI. Native Google Gemini support is built in using the official `google-genai` SDK with `thinking_level="medium"`.

    *How to test: Set `LLM_PROVIDER=gemini`, `GEMINI_API_KEY=...`, and `GEMINI_MODEL=gemini-3.1-flash-lite` in `.env`, restart the backend, check `/health`, and send a chat message.*

### Additional Improvements

- **Clearer Admin vs Supervisor roles:** **Admin (`900001`)** now controls status, reopening, priority, category, assigned team, notes, closing, and review flags. **Supervisor (`900002`)** can inspect cases, reply, close cases, and toggle human review.

  *How to test: Open any ticket as Admin to see all dropdowns; open it as Supervisor to confirm only **Close case** and **Request/Clear human review** appear.*

- **Redesigned Customer Support History:** Active requests sit at the top in their own section, with status filter pills, sortable columns, 10-row pagination, clear **Open chat** buttons, and single-line order IDs.

  *How to test: Log in as Customer (`1`) and open **My support requests** — try the filter pills, column sorting, and page numbers.*

- **Roomier, resizable Staff Dashboard:** When no ticket is selected, the ticket table expands across the full width; clicking a ticket opens a mouse-resizable detail panel with word-wrapped diagnostics, a clearly separated **Case actions** card, and a **Save note** button saved to SQLite.

  *How to test: Open Admin (`900001`), close the detail panel (`X`) to see the wide table, click a ticket, drag the panel's left edge to resize, and save an internal note.*

- **Better readability and branding:** Darkened faint text and bumped tiny labels across all screens, renamed `"Northstar Admin"` to **`Admin`**, and replaced the header mark with a cleaner **Customer Support** logo.

  *How to test: Check the login warning text, top-left logo, Admin header name, and ticket table text — everything is crisp and easy to read.*

- **Automatic cleanup of idle temporary chats:** Temporary chats left inactive for 30 minutes are automatically closed on startup and via a background check, matching the session timeout.

  *How to test: Restart the backend after a temporary chat has been idle for 30+ minutes — it closes automatically as `closed`.*

- **Fresh log file on every restart:** Operational server and app logs are saved in `logs\app.log`, and old logs are automatically cleared whenever the backend restarts.

  *How to test: Restart the backend and open `logs\app.log` — only fresh logs from the latest run appear.*

- **Tidy project setup:** Cleaned unused packages from `requirements.txt`, organized `.env.example` into 4 clear sections, moved Python imports cleanly to file tops, and placed the test runner and reports inside `tests\`.

  *How to test: Open `.env.example`, `requirements.txt`, and run `python tests\run_all_tests.py`.*
