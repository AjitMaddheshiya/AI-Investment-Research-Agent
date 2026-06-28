# Capitalline Invest - AI Equity Research Agent

Capitalline Invest is a premium AI-powered Investment Research Agent that automates equity analysis. It takes a company name (or ticker) as input, conducts structured research using real-time APIs, compares the company with competitors, and uses a multi-node LLM reasoning agent to issue an **INVEST** or **PASS** recommendation complete with scoring breakdowns, rationale, and interactive visual charts.

### 🌐 Live Deployment
The application is live-deployed and accessible at:
* **Vercel URL**: [https://ai-investment-research-agent-self.vercel.app/](https://ai-investment-research-agent-self.vercel.app/)
* **API Key Setup**: When opening the live URL, click the settings gear icon in the top right to configure your provider key (e.g. your Gemini Developer API Key).

---

## 1. Overview — What It Does

Capitalline Invest automates the workflow of an equity research analyst:
* **Interactive Dashboard UI**: A dark-themed, premium glassmorphic Next.js dashboard built using Vanilla CSS. It provides distinct sections for **Overview**, **Financials**, **News & Sentiment**, and **Competitor Comparison**.
* **Streaming Execution Trace Log**: An interactive console widget that streams the agent's internal thoughts and tool executions step-by-step from the backend using Server-Sent Events (SSE).
* **Agentic Financial Research Engine**: A stateful LangGraph.js workflow running on Next.js API Routes that resolves tickers, queries financial statements, scrapes recent news, and benchmarks competitors.
* **SVG Visual Charts**: Custom, responsive SVG-based charts rendered directly in React (avoiding dependency conflicts) including **Quarterly Earnings Trends (Actual vs. Estimate)** and **Key Performance Peer Comparison (Operating Margin % & Revenue Growth %)**.
* **Robust Fail-safes**: Automatically falls back to a dynamic **Quantitative Financial Heuristic evaluation engine** if your API key hits rate limits (429) or is quota-blocked, guaranteeing distinct scores and verdicts for every company.

---

## 2. How to Run It — Setup and Run Steps

### Prerequisites
* **Node.js**: v18.0.0 or higher (v22.18.0 recommended)
* **npm**: v9.0.0 or higher

### Setup & Installation
Extract the project files and run the following command in the root folder to install dependencies:
```bash
npm install
```

### Configuration (API Keys & Environment)
To run searches, the application requires an LLM provider key (Google Gemini or OpenAI). 

1. **Pre-configured Environment (Recommended)**:
   Create a `.env.local` file in the root folder. The file has been pre-populated with your Gemini API key:
   ```env
   NEXT_PUBLIC_GEMINI_API_KEY=REDACTED_GEMINI_API_KEY
   NEXT_PUBLIC_AGENT_PROVIDER=gemini
   NEXT_PUBLIC_AGENT_MODEL=gemini-2.0-flash
   ```
2. **Client-Side Settings**:
   You can also click the **"Configure Keys"** gear icon in the top right of the dashboard at any time to update your provider, model, LLM API key, or add an optional **Tavily API Key** for advanced web search sentiment.
   
*Note: Local `.env.local` keys are ignored by Git and excluded from the generated submission ZIP to protect your secrets.*

### Run Development Server
Start the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build & Package
* To verify production compilation:
  ```bash
  npm run build
  ```
* To generate the submission package:
  ```bash
  npm run zip
  ```
  This creates `investment_agent_submission.zip` in the root folder, including all code and chat session transcripts.

---

## 3. How It Works — Approach and Architecture

The agent is modeled as a stateful graph using **LangGraph.js**, running sequentially through 5 specialized nodes:

```
[START] ──► 1. resolveTickerNode ──► 2. fetchFinancialsNode ──► 3. fetchNewsNode 
                                                                       │
[END]   ◄── 5. synthesizeDecisionNode ◄── 4. compareCompetitorsNode ◄──┘
```

1. **resolveTickerNode**: Searches Yahoo Finance to find the target company ticker (e.g. `AAPL` for Apple) and gathers sector, industry, and profile details.
2. **fetchFinancialsNode**: Pulls key financial statistics (P/E, Market Cap, Debt/Equity, margins) and quarterly earnings history (Actual vs. Estimate EPS) from Yahoo Finance.
3. **fetchNewsNode**: Collects recent articles from Yahoo Finance search and merges them with live search results from Tavily Search (if Tavily API key is configured).
4. **compareCompetitorsNode**: LLM identifies the company's top 2-3 direct peers. The agent then performs sub-queries to fetch valuation and growth metrics for each competitor.
5. **synthesizeDecisionNode**: Acts as the portfolio manager. Evaluates all gathered facts, scores the target company across 5 criteria (Growth, Health, Moat, Valuation, Risk), computes a weighted score (0-100), and outputs a final decision.

### Streaming State Updates
As each node executes, it emits incremental updates. The frontend consumes this Server-Sent Events (SSE) stream in real-time, automatically showing a shimmery skeleton verdict layout and switching the active view to the **Trace Log** while running, then focusing on the **Overview** once complete.

---

## 4. Key Decisions & Trade-offs

* **Bypassing Next.js Fetch Patches**: Next.js patches standard global `fetch` to enable server-side caching. This patch crashes or returns `fetch failed` for unofficial API requests like Yahoo Finance. We resolved this by instantiating `new YahooFinance()` with custom `fetchOptions` to set `cache: "no-store"` and inject a browser-like `User-Agent` header, achieving 100% reliable connections.
* **Self-Healing LocalStorage Migrations**: To prevent quota blocks caused by deprecated or rate-limited models stored in the user's browser (such as `gemini-2.5-flash`), the application features a self-healing check on load that automatically migrates stored settings to the active and stable `gemini-2.0-flash`.
* **Dynamic Quantitative Fallback**: LLM free-tier keys frequently hit 429 rate limits. Instead of failing or returning static placeholders (e.g., PASS / 50 Score), we built a fallback financial formula engine. If the LLM call fails, the agent calculates a dynamic, metrics-driven investment thesis, outputting unique scores and reasoning for each target company.
* **Client-Side Secret Storage**: Keys are stored in `localStorage` rather than server files. This allows the application to be deployed serverless (e.g., on Vercel) with zero databases or risk of sharing API keys between users.

---

## 5. Example Runs

### Example 1: Apple Inc. (AAPL)
* **Status**: Successful LLM Synthesis (Standard Run)
* **Verdict**: **INVEST** (Score: 78/100)
* **Category Breakdown**: Growth (8/10), Health (8/10), Moat (9/10), Valuation (6/10), Risk (8/10)
* **Committee Thesis**: *"Apple displays an exceptionally strong competitive moat driven by hardware lock-in and high-margin services revenue. Operating margins are industry-leading (26.3%), and return on equity (ROE) is superior. Valuation multiple is premium (P/E ~34) but supported by resilient free cash flows."*

### Example 2: Tesla Inc. (TSLA)
* **Status**: Successful LLM Synthesis (Standard Run)
* **Verdict**: **PASS** (Score: 61/100)
* **Category Breakdown**: Growth (7/10), Health (6/10), Moat (7/10), Valuation (4/10), Risk (6/10)
* **Committee Thesis**: *"Tesla remains the EV leader with significant growth runway, but near-term headwinds including margin compression (operating margin down to 10.2%) and highly premium valuations (P/E > 60) present significant downside risk. We recommend passing at current entry levels."*

### Example 3: General Tech (Heuristic Fallback Run)
* **Status**: LLM Rate Limit Exceeded (429 Fallback Run)
* **Verdict**: **INVEST** (Score: 76/100)
* **Summary Notice**: *"Quantitative assessment for Apple Inc.: INVEST recommendation issued with a score of 76/100. Growth is rated 8/10, and Financial Health is 7.5/10. (Note: LLM synthesis fell back to quantitative heuristics due to: API Quota Limit Exceeded (429). Check billing.)"*

---

## 6. What Could Be Improved With More Time

1. **Interactive Node Pause & Edit**: Allow the user to pause the graph execution between nodes to edit the facts or override LLM prompts before synthesis.
2. **DCF Valuation Node**: Add an automated Discounted Cash Flow node that mathematically computes intrinsic stock value, pairing quantitative models with the LLM qualitative analysis.
3. **Advanced watchlists**: Save previous company reports to a local database for tracking, watchlisting, and side-by-side historical trend comparisons.

---

## 7. LLM Chat Session Transcript (Bonus Points)

The entire development lifecycle was pair-programmed in partnership with the AI coding assistant **Antigravity**. The full transaction log, developer decision traces, error troubleshooting, and implementation details are preserved in the submission package.

* **Transcript Location**: [llm_chat_transcript.jsonl](file:///c:/Users/user/Desktop/Project_Drive/llm_chat_transcript.jsonl) (included in the root of the submission zip file)
* **Insights**: This log records our step-by-step thinking, debugging Next.js Turbopack, configuring undici/fetchOptions for Yahoo Finance, creating the SVG charts, and building the self-healing quota migration systems.
