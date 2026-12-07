# ⚖️ KanoonDesk — Your Personal Indian Legal Desk

> **API-Powered Citizen Legal Intelligence & Statutory Platform**  
> Grounded in Indian Statutory Acts: Consumer Protection Act 2019, RTI Act 2005, Model Tenancy Act, IT Act 2000, Negotiable Instruments Act 1881, RERA 2016, CrPC/BNSS, Motor Vehicles Act, POSH Act 2013, and Domestic Violence Act 2005.  
> Built with **Next.js 15 (App Router)**, **Node.js API Routes**, and **Google Gemini API (`@google/genai`)** featuring a warm parchment editorial UI, **12 Indian languages**, natural **Read Aloud (`en-IN` & regional TTS)**, multi-page camera OCR, plain-English legal glossary, and Times New Roman / Noto Serif PDF exports.

---

## Core Capabilities

1. **Document Simplifier**: Upload PDF, TXT, or multi-page camera photos to get a structured plain-language breakdown (facts snapshot, obligations, deadlines, risks, and hard-word explanations) strictly grounded in your uploaded document.
2. **Statutory Q&A**: Ask legal questions grounded in your uploaded file and Indian statutory enactments with exact section citations and downloadable consultation PDFs.
3. **Dispute & Procedure Roadmap**: Select from 9 curated Indian citizen scenarios (Tenancy, Consumer E-Commerce, RTI Delays, Cyber Fraud, Cheque Bounce, RERA Builder Delays, POSH Workplace Harassment, Motor Vehicle Accident Claims, Domestic Violence Protection) or describe a custom issue for a 5-step statutory roadmap.
4. **Legal Notice & Demand Draft**: Generate formal 15-day RPAD statutory demand notices ready to copy, listen to, translate into 12 Indian languages, or export as court-ready PDFs.
5. **Plain-English Legal Glossary**: Instant searchable glossary of everyday Indian legal terms (`LEGAL_JARGON_DICT`).

---

## Quick Launch Instructions

### 1. Prerequisites
- Node.js 20+ (Verified on Node.js v24)
- A Google Gemini API Key (configured in `.env.local` as `GEMINI_API_KEY=...` or entered in **API Settings** in the top navigation bar)

### 2. Install & Run
```bash
npm install
npm run dev
```
Open **`http://localhost:3000`** in your browser.

### 3. Quality, Typecheck, Tests & Production Build
```bash
npm run lint
npm run typecheck
npm test
npm run build
```
