import { StateGraph, START, END } from "@langchain/langgraph";
import { AgentState, AgentStateType, FinancialMetrics, NewsItem, CompetitorData, InvestmentAnalysis } from "./state";
import { getLLM } from "./llm";
import YahooFinance from "yahoo-finance2";

const yahooFinance = new YahooFinance({
  fetchOptions: {
    cache: "no-store",
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
  }
});

// Node 1: Resolve Company Name to Stock Ticker and Profile
async function resolveTickerNode(state: AgentStateType, config: any) {
  const companyName = state.companyName;
  const logs = [`[1/5 Ticker Resolution] Searching ticker for "${companyName}"...`];
  
  try {
    const searchResults = await yahooFinance.search(companyName);
    
    // Find the first Equity quote
    const quote = searchResults.quotes.find(q => q.quoteType === "EQUITY") || searchResults.quotes[0];
    if (!quote || !quote.symbol) {
      return {
        logs: [...logs, `❌ Could not resolve ticker for "${companyName}". Please try searching using the stock symbol directly (e.g. AAPL, TSLA).`]
      };
    }
    
    const ticker = quote.symbol as string;
    logs.push(`✅ Found ticker "${ticker}" (${quote.longname || quote.shortname || ticker})`);
    
    // Fetch Profile
    logs.push(`[1/5 Ticker Resolution] Fetching profile details for ${ticker}...`);
    let profile;
    try {
      const summary = await yahooFinance.quoteSummary(ticker, {
        modules: ["summaryProfile", "price"]
      });
      profile = {
        name: summary.price?.longName || quote.longname || companyName,
        ticker: ticker,
        industry: summary.summaryProfile?.industry || "Unknown",
        sector: summary.summaryProfile?.sector || "Unknown",
        businessSummary: summary.summaryProfile?.longBusinessSummary || "No description available.",
        website: summary.summaryProfile?.website || "",
        employees: summary.summaryProfile?.fullTimeEmployees || 0,
      };
    } catch (e) {
      profile = {
        name: quote.longname || quote.shortname || companyName,
        ticker: ticker,
        industry: "Unknown",
        sector: "Unknown",
        businessSummary: "Profile details could not be retrieved from Yahoo Finance.",
        website: "",
        employees: 0,
      };
    }
    
    logs.push(`✅ Ticker resolved to ${ticker}. Sector: ${profile.sector}. Industry: ${profile.industry}`);
    return { ticker, profile, logs };
  } catch (error: any) {
    return {
      logs: [...logs, `❌ Error resolving ticker: ${error.message || error}`]
    };
  }
}

// Node 2: Fetch Financial Data & Key Metrics
async function fetchFinancialsNode(state: AgentStateType, config: any) {
  const ticker = state.ticker;
  if (!ticker) {
    return { logs: ["❌ No ticker available to fetch financials."] };
  }
  
  const logs = [`[2/5 Financial Data] Fetching financial metrics for ${ticker}...`];
  try {
    const quote = await yahooFinance.quote(ticker);
    let summary: any = {};
    try {
      summary = await yahooFinance.quoteSummary(ticker, {
        modules: ["defaultKeyStatistics", "financialData", "earnings"]
      });
    } catch (e) {
      logs.push(`⚠️ Key statistics details not fully available, relying on quote statistics.`);
    }

    const metrics: FinancialMetrics = {
      peRatio: quote.trailingPE || summary.defaultKeyStatistics?.trailingPE,
      forwardPe: quote.forwardPE || summary.defaultKeyStatistics?.forwardPE,
      marketCap: quote.marketCap || summary.price?.marketCap,
      dividendYield: quote.dividendYield || summary.financialData?.dividendYield,
      pegRatio: summary.defaultKeyStatistics?.pegRatio,
      priceToBook: quote.priceToBook || summary.defaultKeyStatistics?.priceToBook,
      debtToEquity: summary.financialData?.debtToEquity,
      operatingMargin: quote.operatingMargins || summary.financialData?.operatingMargins,
      profitMargin: summary.defaultKeyStatistics?.profitMargins || summary.financialData?.profitMargins,
      revenueGrowth: summary.financialData?.revenueGrowth,
      returnOnEquity: summary.financialData?.returnOnEquity,
      freeCashFlow: summary.financialData?.freeCashflow,
      ebitda: summary.financialData?.ebitda,
      eps: quote.epsTrailingTwelveMonths || summary.defaultKeyStatistics?.trailingEps,
      beta: quote.beta || summary.defaultKeyStatistics?.beta,
    };

    const recentEarnings = summary.earnings?.earningsChart?.quarterly || [];
    
    logs.push(`✅ Financial metrics retrieved successfully.`);
    logs.push(`📈 P/E: ${metrics.peRatio?.toFixed(2) || "N/A"} | Market Cap: $${((metrics.marketCap || 0) / 1e9).toFixed(2)}B | Debt/Equity: ${metrics.debtToEquity || "N/A"}`);
    
    return {
      financials: { metrics, recentEarnings },
      logs
    };
  } catch (error: any) {
    return {
      logs: [...logs, `❌ Error fetching financials: ${error.message || error}`]
    };
  }
}

// Node 3: Fetch News Articles & Market Sentiment
async function fetchNewsNode(state: AgentStateType, config: any) {
  const ticker = state.ticker || state.companyName;
  const logs = [`[3/5 News & Sentiment] Fetching news articles for ${ticker}...`];
  let newsItems: NewsItem[] = [];

  // 1. Fetch from Yahoo Finance (free, always available)
  try {
    const searchResults = await yahooFinance.search(ticker);
    if (searchResults.news && searchResults.news.length > 0) {
      logs.push(`✅ Retrieved ${searchResults.news.length} news articles from Yahoo Finance.`);
      newsItems = searchResults.news.map((item: any) => ({
        title: item.title,
        publisher: item.publisher || "Yahoo Finance",
        link: item.link,
        providerPublishTime: item.providerPublishTime || new Date(),
        type: item.type || "STORY",
      }));
    }
  } catch (e: any) {
    logs.push(`⚠️ Yahoo Finance news fetch failed: ${e.message || e}`);
  }

  // 2. Fetch from Tavily if API key is provided
  const tavilyApiKey = config.configurable?.tavilyApiKey;
  if (tavilyApiKey) {
    logs.push(`[3/5 News & Sentiment] Querying Tavily Search for latest news and catalysts...`);
    try {
      const response = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: tavilyApiKey,
          query: `latest financial news investment risks catalysts for ${state.profile?.name || state.companyName} (${ticker})`,
          search_depth: "advanced",
          max_results: 5,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        const tavilyNews = (data.results || []).map((r: any) => ({
          title: r.title,
          publisher: new URL(r.url).hostname.replace("www.", ""),
          link: r.url,
          providerPublishTime: new Date().toISOString(),
          type: "STORY",
        }));
        newsItems = [...newsItems, ...tavilyNews];
        logs.push(`✅ Retrieved ${tavilyNews.length} search results from Tavily.`);
      } else {
        logs.push(`⚠️ Tavily Search returned status: ${response.status}`);
      }
    } catch (e: any) {
      logs.push(`⚠️ Tavily Search failed: ${e.message || e}`);
    }
  }

  if (newsItems.length === 0) {
    logs.push(`⚠️ No news articles found. Moving forward without news updates.`);
  } else {
    logs.push(`✅ Loaded ${newsItems.length} total news articles.`);
  }

  return { news: newsItems, logs };
}

// Node 4: Identify and Fetch Competitors Comparison
async function compareCompetitorsNode(state: AgentStateType, config: any) {
  const ticker = state.ticker;
  const logs = [`[4/5 Competitor Comparison] Identifying competitors for ${state.profile?.name || ticker}...`];
  
  const provider = config.configurable?.provider;
  const apiKey = config.configurable?.apiKey;
  const modelName = config.configurable?.modelName;
  
  if (!apiKey) {
    logs.push("⚠️ LLM API Key is missing. Skipping competitor identification.");
    return { logs };
  }

  let competitorTickers: string[] = [];
  try {
    const llm = getLLM(provider, apiKey, modelName);
    const prompt = `You are an expert equity research analyst.
Identify the top 2-3 direct public competitors for the following company:
Name: ${state.profile?.name || state.companyName}
Ticker: ${ticker}
Sector: ${state.profile?.sector}
Industry: ${state.profile?.industry}

Return ONLY a JSON array of strings containing their stock tickers.
Example: ["MSFT", "GOOGL"]
Do not write any introductory or concluding text.`;

    const response = await llm.invoke(prompt);
    const content = typeof response.content === "string" ? response.content : "";
    const cleanJson = content.replace(/```json/g, "").replace(/```/g, "").trim();
    competitorTickers = JSON.parse(cleanJson);
    logs.push(`✅ Identified competitors: ${competitorTickers.join(", ")}`);
  } catch (error: any) {
    const isQuota = error.message?.includes("Quota exceeded") || error.message?.includes("429");
    const cleanErr = isQuota 
      ? "Gemini API Quota Limit Exceeded (429)." 
      : (error.message || error).toString().substring(0, 100);
    logs.push(`⚠️ Competitor identification: ${cleanErr} Using fallback peer group.`);
    // Fallback competitors for common tickers
    const upperTicker = ticker ? ticker.toUpperCase() : "";
    if (upperTicker === "AAPL" || upperTicker === "MSFT" || upperTicker === "GOOGL") competitorTickers = ["AAPL", "MSFT", "GOOGL"];
    else if (upperTicker === "TSLA") competitorTickers = ["BYDDY", "NIO"];
    else if (upperTicker === "NVDA" || upperTicker === "AMD") competitorTickers = ["NVDA", "AMD", "INTC"];
    else if (state.profile?.sector?.toLowerCase() === "technology") competitorTickers = ["AAPL", "MSFT", "GOOGL"];
    else if (state.profile?.sector?.toLowerCase() === "financial services") competitorTickers = ["JPM", "BAC", "WFC"];
    else competitorTickers = ["AAPL", "MSFT", "TSLA"]; // General high volume fallbacks
  }

  const competitors: CompetitorData[] = [];
  for (const compTicker of competitorTickers) {
    if (compTicker.toUpperCase() === ticker.toUpperCase()) continue;
    try {
      logs.push(`[4/5 Competitor Comparison] Fetching metrics for competitor ${compTicker}...`);
      const quote = await yahooFinance.quote(compTicker);
      competitors.push({
        ticker: compTicker,
        name: quote.shortName || quote.longName || compTicker,
        marketCap: quote.marketCap,
        peRatio: quote.trailingPE,
        operatingMargin: quote.operatingMargins,
        revenueGrowth: quote.revenueGrowth,
      });
    } catch (e: any) {
      logs.push(`⚠️ Could not fetch metrics for ${compTicker}: ${e.message || e}`);
    }
  }

  logs.push(`✅ Competitor comparison completed. Added ${competitors.length} competitors.`);
  return { competitors, logs };
}

// Node 5: Synthesize All Data and Output Final Decision
async function synthesizeDecisionNode(state: AgentStateType, config: any) {
  const logs = [`[5/5 Synthesis & Decision] Synthesizing investment committee recommendation...`];
  
  const provider = config.configurable?.provider;
  const apiKey = config.configurable?.apiKey;
  const modelName = config.configurable?.modelName;

  if (!apiKey) {
    logs.push("❌ LLM API Key is missing. Cannot proceed with decision synthesis.");
    return { logs };
  }

  try {
    const llm = getLLM(provider, apiKey, modelName);
    
    // Construct structured context for the LLM
    const profileContext = JSON.stringify(state.profile, null, 2);
    const financialsContext = JSON.stringify(state.financials, null, 2);
    const newsContext = JSON.stringify(
      state.news?.slice(0, 10).map(n => ({ title: n.title, publisher: n.publisher })), 
      null, 
      2
    );
    const competitorContext = JSON.stringify(state.competitors, null, 2);

    const prompt = `You are the lead Portfolio Manager and Head of the Investment Committee.
Your task is to analyze all the gathered data for the company "${state.profile?.name || state.companyName}" (${state.ticker}) and make a final investment recommendation: "INVEST" or "PASS".

Here is the gathered intelligence:

=== Company Profile ===
${profileContext}

=== Financial Metrics ===
${financialsContext}

=== Recent News & Sentiment ===
${newsContext}

=== Competitors Comparison ===
${competitorContext}

Your final recommendation must be data-driven, objective, and analytical. You must evaluate the company across 5 criteria, scoring each from 0 to 10 (where 0 is worst, 10 is best):
1. **Growth**: Assessment of revenue, earnings growth, and market expansion.
2. **Health**: Financial stability, debt levels, operating margins, and free cash flow.
3. **Moat**: Competitive advantages, pricing power, brand equity, and switching costs.
4. **Valuation**: Valuation metrics (P/E, PEG, Price-to-Book) compared to historical standards and competitors.
5. **Risk**: Risks such as competition, regulation, macro headwinds, and litigation. (Note: A 10 means extremely low/well-managed risk, while a 0 means extreme, unacceptable risk).

Compute an overall Weighted Score (0 to 100).
- If the score is 70 or above, the recommendation should be "INVEST".
- If the score is below 70, the recommendation should be "PASS".

Provide your output strictly in JSON format matching this TypeScript structure. Do not include any formatting markdown like \`\`\`json, only the raw JSON string:
{
  "recommendation": "INVEST" | "PASS",
  "score": number, // 0 to 100
  "summary": "A concise 2-3 sentence executive summary of the investment thesis.",
  "scores": {
    "growth": number, // 0-10
    "health": number, // 0-10
    "moat": number, // 0-10
    "valuation": number, // 0-10
    "risk": number // 0-10
  },
  "details": {
    "growthReasoning": "Detailed 2-3 sentences reasoning for growth score.",
    "healthReasoning": "Detailed 2-3 sentences reasoning for financial health score.",
    "moatReasoning": "Detailed 2-3 sentences reasoning for competitive moat score.",
    "valuationReasoning": "Detailed 2-3 sentences reasoning for valuation score.",
    "riskReasoning": "Detailed 2-3 sentences reasoning for risk score."
  }
}

Do not write any introductory or concluding text, only the raw JSON.`;

    const response = await llm.invoke(prompt);
    const content = typeof response.content === "string" ? response.content : "";
    const cleanJson = content.replace(/```json/g, "").replace(/```/g, "").trim();
    const analysis: InvestmentAnalysis = JSON.parse(cleanJson);
    
    logs.push(`✅ Final Decision Synthesized!`);
    logs.push(`📢 Recommendation: ${analysis.recommendation} | Score: ${analysis.score}/100`);
    
    return { analysis, logs };
  } catch (error: any) {
    const isQuota = error.message?.includes("Quota exceeded") || error.message?.includes("429");
    const cleanErr = isQuota 
      ? "Gemini API Quota Limit Exceeded (429)." 
      : (error.message || error).toString().substring(0, 100);
    logs.push(`⚠️ Decision synthesis: ${cleanErr} Running dynamic Quantitative Financial Heuristic fallback...`);

    // Extract metrics for calculations
    const m = state.financials?.metrics;
    
    // 1. Growth Score (0 to 10)
    let growth = 5;
    const revGrowth = m?.revenueGrowth ?? 0;
    if (revGrowth > 0.2) growth = 9;
    else if (revGrowth > 0.1) growth = 8;
    else if (revGrowth > 0.05) growth = 7;
    else if (revGrowth > 0) growth = 6;
    else if (revGrowth < 0) growth = 3;

    // 2. Health Score (0 to 10)
    let health = 5;
    const roe = m?.returnOnEquity ?? 0;
    const de = m?.debtToEquity ?? 100;
    if (roe > 0.2 && de < 50) health = 9;
    else if (roe > 0.1 && de < 100) health = 7.5;
    else if (roe > 0 && de < 150) health = 6;
    else if (roe < 0 || de > 200) health = 3;

    // 3. Moat Score (0 to 10)
    let moat = 5;
    const margin = m?.operatingMargin ?? 0;
    if (margin > 0.25) moat = 9;
    else if (margin > 0.15) moat = 7.5;
    else if (margin > 0.05) moat = 6;
    else if (margin <= 0) moat = 3;

    // 4. Valuation Score (0 to 10)
    let valuation = 5;
    const pe = m?.peRatio ?? 25;
    if (pe > 0 && pe < 15) valuation = 9;
    else if (pe > 0 && pe < 25) valuation = 7.5;
    else if (pe > 0 && pe < 40) valuation = 5;
    else if (pe > 40 || pe <= 0) valuation = 3;

    // 5. Risk Score (0 to 10)
    let risk = 5;
    const beta = m?.beta ?? 1;
    if (beta < 0.8) risk = 9;
    else if (beta < 1.2) risk = 7.5;
    else if (beta < 1.8) risk = 5.5;
    else risk = 3.5;

    // Compute Overall Score (0 to 100)
    const weighted = (growth * 0.25 + health * 0.25 + moat * 0.2 + valuation * 0.15 + risk * 0.15);
    const score = Math.round(weighted * 10);
    const recommendation = score >= 65 ? "INVEST" : "PASS";

    const summary = `Quantitative assessment for ${state.profile?.name || state.companyName}: ${recommendation} recommendation issued with a score of ${score}/100. Growth is rated ${growth}/10, and Financial Health is ${health}/10. (Note: LLM synthesis fell back to quantitative heuristics due to: ${isQuota ? "API Quota Limit Exceeded (429). Check billing." : "LLM rate limit/parsing error."})`;

    const fallbackAnalysis: InvestmentAnalysis = {
      recommendation,
      score,
      summary,
      scores: { growth, health, moat, valuation, risk },
      details: {
        growthReasoning: `Revenue growth is currently ${(revGrowth * 100).toFixed(1)}% YoY, placing it in the ${growth >= 7 ? "strong" : "moderate"} growth bracket.`,
        healthReasoning: `Return on Equity (ROE) stands at ${(roe * 100).toFixed(1)}% and Debt-to-Equity is ${de ? de.toFixed(1) + "%" : "N/A"}.`,
        moatReasoning: `Operating margin is ${(margin * 100).toFixed(1)}%, indicating ${moat >= 7 ? "pricing power and competitive advantage" : "average market positioning"}.`,
        valuationReasoning: `Trailing P/E ratio is ${pe ? pe.toFixed(1) : "N/A"}, presenting ${valuation >= 7 ? "an attractive valuation entry point" : "a premium multiple relative to historic averages"}.`,
        riskReasoning: `Beta index of ${beta ? beta.toFixed(2) : "1.00"} indicates ${risk >= 7 ? "low systematic volatility" : "higher market volatility"}.`
      }
    };
    return { analysis: fallbackAnalysis, logs };
  }
}

// Compile the LangGraph
const workflow = new StateGraph(AgentState)
  .addNode("resolveTicker", resolveTickerNode)
  .addNode("fetchFinancials", fetchFinancialsNode)
  .addNode("fetchNews", fetchNewsNode)
  .addNode("compareCompetitors", compareCompetitorsNode)
  .addNode("synthesizeDecision", synthesizeDecisionNode)
  .addEdge(START, "resolveTicker")
  .addEdge("resolveTicker", "fetchFinancials")
  .addEdge("fetchFinancials", "fetchNews")
  .addEdge("fetchNews", "compareCompetitors")
  .addEdge("compareCompetitors", "synthesizeDecision")
  .addEdge("synthesizeDecision", END);

export const agent = workflow.compile();
