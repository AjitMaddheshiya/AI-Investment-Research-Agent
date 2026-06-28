import { Annotation } from "@langchain/langgraph";

export interface CompanyProfile {
  name: string;
  ticker: string;
  industry: string;
  sector: string;
  businessSummary: string;
  website: string;
  employees: number;
}

export interface FinancialMetrics {
  peRatio?: number;
  forwardPe?: number;
  marketCap?: number;
  dividendYield?: number;
  pegRatio?: number;
  priceToBook?: number;
  debtToEquity?: number;
  operatingMargin?: number;
  profitMargin?: number;
  revenueGrowth?: number;
  returnOnEquity?: number;
  freeCashFlow?: number;
  ebitda?: number;
  eps?: number;
  beta?: number;
}

export interface FinancialData {
  metrics: FinancialMetrics;
  recentEarnings: any[];
}

export interface NewsItem {
  title: string;
  publisher: string;
  link: string;
  providerPublishTime: Date | string;
  type: string;
}

export interface CompetitorData {
  ticker: string;
  name: string;
  marketCap?: number;
  peRatio?: number;
  operatingMargin?: number;
  revenueGrowth?: number;
}

export interface InvestmentAnalysis {
  recommendation: "INVEST" | "PASS";
  score: number; // 0 to 100
  summary: string;
  scores: {
    growth: number;      // 0-10
    health: number;      // 0-10
    moat: number;        // 0-10
    valuation: number;   // 0-10
    risk: number;        // 0-10
  };
  details: {
    growthReasoning: string;
    healthReasoning: string;
    moatReasoning: string;
    valuationReasoning: string;
    riskReasoning: string;
  };
}

export const AgentState = Annotation.Root({
  companyName: Annotation<string>(),
  ticker: Annotation<string>(),
  profile: Annotation<CompanyProfile>(),
  financials: Annotation<FinancialData>(),
  news: Annotation<NewsItem[]>({
    reducer: (x, y) => {
      const combined = [...(x || []), ...(y || [])];
      const seen = new Set();
      return combined.filter(item => {
        const key = item.link || item.title;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    },
    default: () => [],
  }),
  competitors: Annotation<CompetitorData[]>({
    reducer: (x, y) => {
      const combined = [...(x || []), ...(y || [])];
      const seen = new Set();
      return combined.filter(item => {
        if (seen.has(item.ticker)) return false;
        seen.add(item.ticker);
        return true;
      });
    },
    default: () => [],
  }),
  logs: Annotation<string[]>({
    reducer: (x, y) => [...(x || []), ...(y || [])],
    default: () => [],
  }),
  analysis: Annotation<InvestmentAnalysis>(),
});

export type AgentStateType = typeof AgentState.State;
