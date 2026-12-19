# QuoteWise · Ctrl + Print

An AI-assisted, human-decided quotation comparison prototype for **Ctrl + Print**, a fictional printing and merch shop in the Philippines. It compares two or three anonymized supplier quotations per Request for Quotation (RFQ), flags risks, recalculates weighted scores in code to double-check AI math, and keeps every final decision with a human procurement officer.

> **Class prototype notice:** This app uses dummy data only and keeps all state strictly inside your browser session (no database, cookies, or `localStorage`). Do not enter real IDs, TINs, personal phone numbers, or home addresses.

## Prerequisites

- **Node.js 22.18 or later** (Node.js 22.24+ recommended — `npm start` runs `server.ts` directly with Node's built-in TypeScript support)
- **npm** (included with Node.js)
- **A Gemini API key** from Google AI Studio

Check your installed versions:

```bash
node -v
npm -v
```

## Launch from GitHub

### 1. Clone the repository

```bash
git clone <your-github-repo-url>
cd <repo-folder>
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example environment file to `.env`:

```bash
cp .env.example .env
```

On Windows (PowerShell):

```powershell
Copy-Item .env.example .env
```

Open `.env` and set your Gemini API key:

```env
GEMINI_API_KEY="your_actual_gemini_api_key"
APP_URL="http://localhost:3000"
```

> `.env` is listed in `.gitignore`, so your API key will not be committed back to GitHub. Never share or push your `.env` file.

### 4. Start the app locally (development)

```bash
npm run dev
```

Open your browser at **http://localhost:3000**.

This starts the Express backend (`server.ts`) with Vite middleware, serving both the React app and the `/api/evaluate`, `/api/notices`, and `/api/chat` routes on port `3000`.

## Production Build & Run

To build the frontend and run the Express server in production mode:

```bash
npm run build
NODE_ENV=production npm start
```

On Windows (PowerShell):

```powershell
npm run build
$env:NODE_ENV="production"; npm start
```

If port `3000` is already in use, pass a different port via `PORT`:

```bash
PORT=3001 NODE_ENV=production npm start
```

## Optional: Tests & Type Checks

Run the unit tests for PII redaction and score recalculation:

```bash
npx tsx --test src/utils/redaction.test.ts src/utils/scoring.test.ts
```

Run TypeScript type checking:

```bash
npm run lint
```

## How It Works (Quick Reference)

1. Choose one of the six open RFQs (`RFQ-001` through `RFQ-006`) from the dropdown.
2. Paste anonymized quotes for **Supplier A** and **Supplier B** (optionally click **Add Supplier C**), or use **Load sample quotes** / **Test redaction & flags** to try dummy data right away.
3. Select each supplier's past-performance rating (`1` to `5` or **No record**) from officer records.
4. Click **Evaluate** to run scoring against fixed policy weights:
   - Price: **35%**
   - Spec compliance: **30%**
   - Delivery lead time: **15%**
   - Defect/return policy: **10%**
   - Past performance: **10%**
5. Review the score table, local math verification line, colored flag chips, and explanation, then use **Approve shortlist**, **Override** (requires a written reason), **Request Human Review**, **Draft supplier notices**, or the follow-up chat box.

## Privacy & Safeguards

- **Two-layer redaction:** TINs, phone numbers, and email addresses are replaced with `[REDACTED]` in the browser before leaving the page and checked again on the server before calling Gemini.
- **No external persistence:** Evaluations, notices, chat messages, and the decision log exist only in browser memory for the current tab. Server-side Gemini calls pass `store: false`.
- **Server-side API key:** `GEMINI_API_KEY` is read only by `server.ts` and is never bundled into the browser code.
- **Data Protection Officer (fictional prototype contact):** `dpo@ctrlprint.example`

## Troubleshooting

- **`Gemini API key is missing or invalid`:** Confirm `.env` exists in the project root, `GEMINI_API_KEY` has a valid key without extra spaces, and restart the server after editing `.env`.
- **`npm start` fails on an older Node version:** Upgrade to Node.js 22.18+ or run `npm run dev` (which uses `tsx`).
- **Port 3000 already in use:** Stop the process using port `3000` or start with `PORT=3001 npm run dev`.
- **Build cleanup:** Run `npm run clean` to remove `dist/` before rebuilding.
