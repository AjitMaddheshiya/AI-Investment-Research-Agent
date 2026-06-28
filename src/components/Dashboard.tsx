"use client";

import React, { useState } from "react";
import { 
  TrendingUp, 
  Activity, 
  Shield, 
  DollarSign, 
  AlertCircle, 
  ExternalLink, 
  Globe, 
  Users, 
  FileText, 
  BarChart3, 
  Newspaper, 
  ArrowRightLeft,
  Briefcase
} from "lucide-react";
import { AgentStateType } from "@/lib/agent/state";
import AgentLogs from "./AgentLogs";

interface DashboardProps {
  stateData: AgentStateType;
  isAnalyzing: boolean;
}

type TabType = "overview" | "financials" | "sentiment" | "competitors" | "logs";

// ==========================================
// PURE SVG VISUAL CHARTS (ZERO DEPENDENCY)
// ==========================================

function EarningsChart({ earnings }: { earnings: any[] }) {
  if (!earnings || earnings.length === 0) return null;
  
  const height = 220;
  const width = 600;
  const paddingLeft = 45;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 35;
  
  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;
  
  // Find min/max values
  const allVals = earnings.flatMap(e => [e.actual, e.estimate]).filter(v => typeof v === 'number' && !isNaN(v));
  const maxVal = allVals.length > 0 ? Math.max(...allVals) : 1;
  const minVal = allVals.length > 0 ? Math.min(...allVals) : -1;
  
  // Compute limit
  const absMax = Math.max(Math.abs(maxVal), Math.abs(minVal));
  const limit = Math.ceil(absMax * 1.15 * 10) / 10 || 1;
  
  const getY = (val: number) => {
    const ratio = (val - (-limit)) / (limit * 2);
    return paddingTop + chartHeight * (1 - ratio);
  };
  
  const yZero = getY(0);
  const numQuarters = earnings.length;
  const groupWidth = chartWidth / numQuarters;
  const barWidth = Math.max(groupWidth * 0.22, 10);
  
  return (
    <div className="chart-container" style={{ margin: "1.5rem 0", padding: "1.25rem", background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", borderRadius: "12px" }}>
      <h3 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "1rem", color: "var(--color-text-primary)" }}>Quarterly Earnings Trend (Actual vs Estimate)</h3>
      <div style={{ position: "relative", width: "100%", height: "220px" }}>
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
          {/* Grid lines */}
          <line x1={paddingLeft} y1={getY(limit)} x2={width - paddingRight} y2={getY(limit)} stroke="var(--border-color)" strokeDasharray="4 4" />
          <line x1={paddingLeft} y1={getY(limit / 2)} x2={width - paddingRight} y2={getY(limit / 2)} stroke="var(--border-color)" strokeDasharray="4 4" />
          <line x1={paddingLeft} y1={yZero} x2={width - paddingRight} y2={yZero} stroke="rgba(255,255,255,0.25)" strokeWidth={1.5} />
          <line x1={paddingLeft} y1={getY(-limit / 2)} x2={width - paddingRight} y2={getY(-limit / 2)} stroke="var(--border-color)" strokeDasharray="4 4" />
          <line x1={paddingLeft} y1={getY(-limit)} x2={width - paddingRight} y2={getY(-limit)} stroke="var(--border-color)" strokeDasharray="4 4" />
          
          {/* Y Axis Labels */}
          <text x={paddingLeft - 8} y={getY(limit) + 4} textAnchor="end" fill="var(--color-text-muted)" style={{ fontSize: "11px", fontFamily: "var(--font-mono)" }}>{limit.toFixed(2)}</text>
          <text x={paddingLeft - 8} y={getY(limit / 2) + 4} textAnchor="end" fill="var(--color-text-muted)" style={{ fontSize: "11px", fontFamily: "var(--font-mono)" }}>{(limit / 2).toFixed(2)}</text>
          <text x={paddingLeft - 8} y={yZero + 4} textAnchor="end" fill="var(--color-text-muted)" style={{ fontSize: "11px", fontFamily: "var(--font-mono)" }}>0.00</text>
          <text x={paddingLeft - 8} y={getY(-limit / 2) + 4} textAnchor="end" fill="var(--color-text-muted)" style={{ fontSize: "11px", fontFamily: "var(--font-mono)" }}>{(-limit / 2).toFixed(2)}</text>
          <text x={paddingLeft - 8} y={getY(-limit) + 4} textAnchor="end" fill="var(--color-text-muted)" style={{ fontSize: "11px", fontFamily: "var(--font-mono)" }}>{-limit.toFixed(2)}</text>
          
          {/* Bars */}
          {earnings.map((q, idx) => {
            const xCenter = paddingLeft + (idx * groupWidth) + (groupWidth / 2);
            const xEst = xCenter - barWidth - 3;
            const xAct = xCenter + 3;
            
            const estVal = q.estimate ?? 0;
            const actVal = q.actual ?? 0;
            
            const estY = estVal >= 0 ? getY(estVal) : yZero;
            const estH = Math.abs(getY(estVal) - yZero);
            const actY = actVal >= 0 ? getY(actVal) : yZero;
            const actH = Math.abs(getY(actVal) - yZero);
            
            return (
              <g key={idx}>
                {/* Estimate Bar */}
                <rect 
                  x={xEst} 
                  y={estY} 
                  width={barWidth} 
                  height={Math.max(estH, 1.5)} 
                  fill="var(--color-text-muted)" 
                  opacity={0.5}
                  rx={3}
                />
                
                {/* Actual Bar */}
                <rect 
                  x={xAct} 
                  y={actY} 
                  width={barWidth} 
                  height={Math.max(actH, 1.5)} 
                  fill={actVal >= estVal ? "var(--color-invest)" : "var(--color-pass)"} 
                  rx={3}
                />
                
                {/* X Axis Label */}
                <text 
                  x={xCenter} 
                  y={height - paddingBottom + 18} 
                  textAnchor="middle" 
                  fill="var(--color-text-secondary)"
                  style={{ fontSize: "11px", fontWeight: 600 }}
                >
                  {q.date || `Q${idx + 1}`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      
      {/* Legend */}
      <div style={{ display: "flex", justifyContent: "center", gap: "1.5rem", marginTop: "1rem", fontSize: "0.85rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--color-text-secondary)" }}>
          <span style={{ display: "inline-block", width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "var(--color-text-muted)", opacity: 0.5 }}></span>
          Estimate EPS
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--color-text-secondary)" }}>
          <span style={{ display: "inline-block", width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "var(--color-invest)" }}></span>
          Actual EPS (Beat/Meet)
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--color-text-secondary)" }}>
          <span style={{ display: "inline-block", width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "var(--color-pass)" }}></span>
          Actual EPS (Miss)
        </div>
      </div>
    </div>
  );
}

function CompetitorsMarginChart({ target, competitors }: { target: { ticker: string, name: string, operatingMargin?: number, revenueGrowth?: number }, competitors: any[] }) {
  const allData = [
    { ticker: target.ticker, margin: target.operatingMargin ?? 0, growth: target.revenueGrowth ?? 0, isTarget: true },
    ...competitors.map(c => ({ ticker: c.ticker, margin: c.operatingMargin ?? 0, growth: c.revenueGrowth ?? 0, isTarget: false }))
  ];

  const height = 220;
  const width = 500;
  const paddingLeft = 45;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 35;
  
  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const allPctVals = allData.flatMap(d => [d.margin, d.growth]);
  const maxVal = Math.max(...allPctVals, 0.1) * 1.15;
  const minVal = Math.min(...allPctVals, -0.05) * 1.15;
  const limit = Math.ceil(Math.max(Math.abs(maxVal), Math.abs(minVal)) * 10) / 10 || 0.1;

  const getY = (val: number) => {
    const ratio = (val - (-limit)) / (limit * 2);
    return paddingTop + chartHeight * (1 - ratio);
  };

  const yZero = getY(0);
  const groupWidth = chartWidth / allData.length;
  const barWidth = Math.max(groupWidth * 0.22, 10);

  return (
    <div className="chart-container" style={{ margin: "1.5rem 0", padding: "1.25rem", background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", borderRadius: "12px" }}>
      <h3 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "1rem", color: "var(--color-text-primary)" }}>Key Performance Comparison (%)</h3>
      <div style={{ position: "relative", width: "100%", height: "220px" }}>
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
          {/* Grid lines */}
          <line x1={paddingLeft} y1={getY(limit)} x2={width - paddingRight} y2={getY(limit)} stroke="var(--border-color)" strokeDasharray="4 4" />
          <line x1={paddingLeft} y1={yZero} x2={width - paddingRight} y2={yZero} stroke="rgba(255,255,255,0.25)" strokeWidth={1.5} />
          <line x1={paddingLeft} y1={getY(-limit)} x2={width - paddingRight} y2={getY(-limit)} stroke="var(--border-color)" strokeDasharray="4 4" />

          {/* Y Axis Labels */}
          <text x={paddingLeft - 8} y={getY(limit) + 4} textAnchor="end" fill="var(--color-text-muted)" style={{ fontSize: "11px", fontFamily: "var(--font-mono)" }}>{(limit * 100).toFixed(0)}%</text>
          <text x={paddingLeft - 8} y={yZero + 4} textAnchor="end" fill="var(--color-text-muted)" style={{ fontSize: "11px", fontFamily: "var(--font-mono)" }}>0%</text>
          <text x={paddingLeft - 8} y={getY(-limit) + 4} textAnchor="end" fill="var(--color-text-muted)" style={{ fontSize: "11px", fontFamily: "var(--font-mono)" }}>{(-limit * 100).toFixed(0)}%</text>

          {/* Bars */}
          {allData.map((d, idx) => {
            const xCenter = paddingLeft + (idx * groupWidth) + (groupWidth / 2);
            const xMargin = xCenter - barWidth - 3;
            const xGrowth = xCenter + 3;

            const marginH = Math.abs(getY(d.margin) - yZero);
            const growthH = Math.abs(getY(d.growth) - yZero);

            const marginY = d.margin >= 0 ? getY(d.margin) : yZero;
            const growthY = d.growth >= 0 ? getY(d.growth) : yZero;

            return (
              <g key={idx}>
                {/* Margin Bar */}
                <rect 
                  x={xMargin} 
                  y={marginY} 
                  width={barWidth} 
                  height={Math.max(marginH, 1.5)} 
                  fill={d.isTarget ? "var(--primary)" : "var(--color-text-muted)"} 
                  opacity={d.isTarget ? 1 : 0.6}
                  rx={3}
                />

                {/* Growth Bar */}
                <rect 
                  x={xGrowth} 
                  y={growthY} 
                  width={barWidth} 
                  height={Math.max(growthH, 1.5)} 
                  fill={d.isTarget ? "var(--secondary)" : "rgba(6, 182, 212, 0.4)"} 
                  rx={3}
                />

                {/* X Axis Label */}
                <text 
                  x={xCenter} 
                  y={height - paddingBottom + 18} 
                  textAnchor="middle" 
                  fill={d.isTarget ? "var(--secondary)" : "var(--color-text-secondary)"}
                  style={{ fontSize: "11px", fontWeight: d.isTarget ? 800 : 600 }}
                >
                  {d.ticker} {d.isTarget ? "*" : ""}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div style={{ display: "flex", justifyContent: "center", gap: "1rem", flexWrap: "wrap", marginTop: "1rem", fontSize: "0.85rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--color-text-secondary)" }}>
          <span style={{ display: "inline-block", width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "var(--primary)" }}></span>
          Target Operating Margin
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--color-text-secondary)" }}>
          <span style={{ display: "inline-block", width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "var(--secondary)" }}></span>
          Target Revenue Growth
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--color-text-secondary)" }}>
          <span style={{ display: "inline-block", width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "var(--color-text-muted)", opacity: 0.6 }}></span>
          Peer Operating Margin
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--color-text-secondary)" }}>
          <span style={{ display: "inline-block", width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "rgba(6, 182, 212, 0.4)" }}></span>
          Peer Revenue Growth
        </div>
      </div>
    </div>
  );
}

export default function Dashboard({ stateData, isAnalyzing }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const previousIsAnalyzing = React.useRef(isAnalyzing);

  React.useEffect(() => {
    // Automatically focus on the Trace Log tab when analysis starts
    if (isAnalyzing && !previousIsAnalyzing.current) {
      setActiveTab("logs");
    } 
    // Automatically focus on Overview once analysis finishes
    else if (!isAnalyzing && previousIsAnalyzing.current) {
      setActiveTab("overview");
    }
    previousIsAnalyzing.current = isAnalyzing;
  }, [isAnalyzing]);

  const { profile, financials, news, competitors, analysis, logs } = stateData;

  if (!profile && logs.length > 0) {
    // Show logs if we have started execution but don't have profile yet
    return <AgentLogs logs={logs} isAnalyzing={isAnalyzing} />;
  }

  if (!profile) {
    return null;
  }

  const isInvest = analysis?.recommendation === "INVEST";
  const score = analysis?.score || 0;

  // Format big numbers like Market Cap
  const formatCompactNumber = (num?: number) => {
    if (num === undefined || num === null) return "N/A";
    if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    return `$${num.toLocaleString()}`;
  };

  // Format percentage
  const formatPercent = (num?: number) => {
    if (num === undefined || num === null) return "N/A";
    return `${(num * 100).toFixed(2)}%`;
  };

  // SVG Gauge calculations
  const strokeDasharray = 2 * Math.PI * 58; // Radius = 58
  const strokeDashoffset = strokeDasharray - (score / 100) * strokeDasharray;

  return (
    <div className="dashboard-grid">
      {/* Sidebar: Recommendation & Breakdown */}
      <div className="summary-sidebar">
        {analysis ? (
          <div className={`verdict-box card ${isInvest ? "invest" : "pass"}`}>
            <span style={{ fontSize: "0.85rem", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em", color: "var(--color-text-secondary)" }}>
              Investment Verdict
            </span>
            <div className="verdict-badge">{analysis.recommendation}</div>
            
            {/* Animated Gauge */}
            <div className="score-container">
              <svg className="score-svg">
                <circle className="circle-bg" cx="70" cy="70" r="58" />
                <circle 
                  className="circle-progress" 
                  cx="70" 
                  cy="70" 
                  r="58" 
                  stroke={isInvest ? "var(--color-invest)" : "var(--color-pass)"}
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  style={{ filter: `drop-shadow(0 0 4px ${isInvest ? "var(--color-invest-glow)" : "var(--color-pass-glow)"})` }}
                />
              </svg>
              <div className="score-text">
                {score}
                <span>Score</span>
              </div>
            </div>

            <p style={{ fontSize: "0.9rem", color: "var(--color-text-primary)", lineHeight: 1.4, margin: "0.5rem 0" }}>
              {analysis.summary}
            </p>
          </div>
        ) : (
          <div className="verdict-box card" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "260px", background: "rgba(22, 28, 45, 0.4)", border: "1px dashed var(--border-color)", gap: "1rem", padding: "2rem", borderRadius: "16px" }}>
            <Activity className="brand-icon pulse-dot" style={{ width: "32px", height: "32px", color: "var(--primary)" }} />
            <span style={{ fontSize: "0.9rem", color: "var(--color-text-secondary)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Synthesizing Verdict...
            </span>
            <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", textAlign: "center", lineHeight: 1.4 }}>
              The investment committee is currently evaluating financial statements and sentiment indicators.
            </p>
          </div>
        )}

        {/* Scoring Breakdown */}
        {analysis ? (
          <div className="card">
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "1.25rem", color: "var(--color-text-primary)" }}>
              Category Breakdown
            </h3>
            <div className="scores-grid">
              <div className="score-row">
                <div className="score-row-header">
                  <span style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <TrendingUp style={{ width: "16px", height: "16px", color: "var(--secondary)" }} /> Growth
                  </span>
                  <span>{analysis.scores.growth}/10</span>
                </div>
                <div className="score-bar-bg">
                  <div className="score-bar-fill" style={{ width: `${analysis.scores.growth * 10}%` }}></div>
                </div>
              </div>

              <div className="score-row">
                <div className="score-row-header">
                  <span style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <Activity style={{ width: "16px", height: "16px", color: "var(--secondary)" }} /> Health
                  </span>
                  <span>{analysis.scores.health}/10</span>
                </div>
                <div className="score-bar-bg">
                  <div className="score-bar-fill" style={{ width: `${analysis.scores.health * 10}%` }}></div>
                </div>
              </div>

              <div className="score-row">
                <div className="score-row-header">
                  <span style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <Shield style={{ width: "16px", height: "16px", color: "var(--secondary)" }} /> Moat
                  </span>
                  <span>{analysis.scores.moat}/10</span>
                </div>
                <div className="score-bar-bg">
                  <div className="score-bar-fill" style={{ width: `${analysis.scores.moat * 10}%` }}></div>
                </div>
              </div>

              <div className="score-row">
                <div className="score-row-header">
                  <span style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <DollarSign style={{ width: "16px", height: "16px", color: "var(--secondary)" }} /> Valuation
                  </span>
                  <span>{analysis.scores.valuation}/10</span>
                </div>
                <div className="score-bar-bg">
                  <div className="score-bar-fill" style={{ width: `${analysis.scores.valuation * 10}%` }}></div>
                </div>
              </div>

              <div className="score-row">
                <div className="score-row-header">
                  <span style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <AlertCircle style={{ width: "16px", height: "16px", color: "var(--secondary)" }} /> Risk Management
                  </span>
                  <span>{analysis.scores.risk}/10</span>
                </div>
                <div className="score-bar-bg">
                  <div className="score-bar-fill" style={{ width: `${analysis.scores.risk * 10}%` }}></div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="card" style={{ opacity: 0.6 }}>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "1.25rem", color: "var(--color-text-primary)" }}>
              Category Breakdown
            </h3>
            <div className="scores-grid">
              {["Growth", "Financial Health", "Moat Strength", "Valuation Peer", "Risk Management"].map((category, idx) => (
                <div key={idx} className="score-row">
                  <div className="score-row-header" style={{ fontSize: "0.9rem" }}>
                    <span>{category}</span>
                    <span style={{ color: "var(--color-text-muted)", fontSize: "0.8rem" }}>Evaluating...</span>
                  </div>
                  <div className="score-bar-bg" style={{ overflow: "hidden", position: "relative" }}>
                    <div className="score-bar-fill shimmer-bar" style={{ width: "100%", height: "100%", background: "linear-gradient(90deg, rgba(255,255,255,0.03) 0%, rgba(99,102,241,0.15) 50%, rgba(255,255,255,0.03) 100%)", backgroundSize: "200% 100%" }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Content Area: Tabs & Details */}
      <div className="card" style={{ display: "flex", flexDirection: "column" }}>
        {/* Tabs Headers */}
        <div className="tabs-nav">
          <button 
            className={`tab-btn ${activeTab === "overview" ? "active" : ""}`}
            onClick={() => setActiveTab("overview")}
          >
            <span style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <FileText style={{ width: "16px", height: "16px" }} /> Overview
            </span>
          </button>
          <button 
            className={`tab-btn ${activeTab === "financials" ? "active" : ""}`}
            onClick={() => setActiveTab("financials")}
            disabled={!financials}
          >
            <span style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <BarChart3 style={{ width: "16px", height: "16px" }} /> Financials
            </span>
          </button>
          <button 
            className={`tab-btn ${activeTab === "sentiment" ? "active" : ""}`}
            onClick={() => setActiveTab("sentiment")}
            disabled={!news || news.length === 0}
          >
            <span style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Newspaper style={{ width: "16px", height: "16px" }} /> News & Sentiment
            </span>
          </button>
          <button 
            className={`tab-btn ${activeTab === "competitors" ? "active" : ""}`}
            onClick={() => setActiveTab("competitors")}
            disabled={competitors.length === 0}
          >
            <span style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <ArrowRightLeft style={{ width: "16px", height: "16px" }} /> Competitors
            </span>
          </button>
          <button 
            className={`tab-btn ${activeTab === "logs" ? "active" : ""}`}
            onClick={() => setActiveTab("logs")}
          >
            <span style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <Activity style={{ width: "16px", height: "16px" }} /> Trace Log
            </span>
          </button>
        </div>

        {/* Tab Contents */}
        <div style={{ flex: 1 }}>
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div>
              <h2 className="section-title">
                <Briefcase style={{ width: "20px", height: "20px", color: "var(--primary)" }} /> Company Profile
              </h2>
              
              <div className="info-grid">
                <div className="info-item">
                  <div className="info-label">Official Name</div>
                  <div className="info-value">{profile.name}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Ticker Symbol</div>
                  <div className="info-value">{profile.ticker}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Sector</div>
                  <div className="info-value">{profile.sector}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Industry</div>
                  <div className="info-value">{profile.industry}</div>
                </div>
                {profile.employees > 0 && (
                  <div className="info-item">
                    <div className="info-label">Employees</div>
                    <div className="info-value" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                      <Users style={{ width: "16px", height: "16px", color: "var(--color-text-secondary)" }} />
                      {profile.employees.toLocaleString()}
                    </div>
                  </div>
                )}
                {profile.website && (
                  <div className="info-item">
                    <div className="info-label">Website</div>
                    <div className="info-value">
                      <a 
                        href={profile.website} 
                        target="_blank" 
                        rel="noreferrer" 
                        style={{ color: "var(--secondary)", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}
                      >
                        Visit <ExternalLink style={{ width: "14px", height: "14px" }} />
                      </a>
                    </div>
                  </div>
                )}
              </div>

              <div className="section-card" style={{ marginTop: "2rem" }}>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.75rem" }}>Business Summary</h3>
                <p style={{ color: "var(--color-text-secondary)", fontSize: "0.95rem", lineHeight: 1.6, textAlign: "justify" }}>
                  {profile.businessSummary}
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: FINANCIALS */}
          {activeTab === "financials" && financials && (
            <div>
              <h2 className="section-title">
                <BarChart3 style={{ width: "20px", height: "20px", color: "var(--primary)" }} /> Financial Intelligence
              </h2>

              <div className="info-grid">
                <div className="info-item">
                  <div className="info-label">Market Capitalization</div>
                  <div className="info-value">{formatCompactNumber(financials.metrics.marketCap)}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Trailing P/E</div>
                  <div className="info-value">{financials.metrics.peRatio?.toFixed(2) || "N/A"}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">PEG Ratio</div>
                  <div className="info-value">{financials.metrics.pegRatio?.toFixed(2) || "N/A"}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Revenue Growth (YoY)</div>
                  <div className="info-value">{formatPercent(financials.metrics.revenueGrowth)}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Operating Margin</div>
                  <div className="info-value">{formatPercent(financials.metrics.operatingMargin)}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Debt-to-Equity</div>
                  <div className="info-value">{financials.metrics.debtToEquity !== undefined ? `${financials.metrics.debtToEquity.toFixed(2)}%` : "N/A"}</div>
                </div>
              </div>

              <div className="sentiment-highlights" style={{ marginTop: "2rem" }}>
                <div className="catalysts-box" style={{ background: "rgba(99, 102, 241, 0.02)", border: "1px solid rgba(99, 102, 241, 0.12)" }}>
                  <h3 style={{ color: "var(--primary)" }}>Key Valuations</h3>
                  <ul className="bullet-list">
                    <li><strong>Forward P/E:</strong> {financials.metrics.forwardPe?.toFixed(2) || "N/A"}</li>
                    <li><strong>Price-to-Book:</strong> {financials.metrics.priceToBook?.toFixed(2) || "N/A"}</li>
                    <li><strong>Trailing EPS:</strong> {financials.metrics.eps ? `$${financials.metrics.eps.toFixed(2)}` : "N/A"}</li>
                    <li><strong>Dividend Yield:</strong> {financials.metrics.dividendYield ? `${(financials.metrics.dividendYield * 100).toFixed(2)}%` : "N/A"}</li>
                  </ul>
                </div>

                <div className="risks-box" style={{ background: "rgba(6, 182, 212, 0.02)", border: "1px solid rgba(6, 182, 212, 0.12)" }}>
                  <h3 style={{ color: "var(--secondary)" }}>Financial Health Indices</h3>
                  <ul className="bullet-list">
                    <li><strong>Return on Equity (ROE):</strong> {formatPercent(financials.metrics.returnOnEquity)}</li>
                    <li><strong>Free Cash Flow (FCF):</strong> {formatCompactNumber(financials.metrics.freeCashFlow)}</li>
                    <li><strong>EBITDA:</strong> {formatCompactNumber(financials.metrics.ebitda)}</li>
                    <li><strong>Beta (Volatility):</strong> {financials.metrics.beta?.toFixed(2) || "N/A"}</li>
                  </ul>
                </div>
              </div>

              {financials.recentEarnings && financials.recentEarnings.length > 0 && (
                <div style={{ marginTop: "2rem" }}>
                  <EarningsChart earnings={financials.recentEarnings} />
                  <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.75rem", marginTop: "2rem" }}>Quarterly Earnings History</h3>
                  <div className="table-container">
                    <table className="premium-table">
                      <thead>
                        <tr>
                          <th>Quarter</th>
                          <th>Actual EPS</th>
                          <th>Estimate EPS</th>
                          <th>Surprise EPS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {financials.recentEarnings.map((item: any, idx: number) => {
                          const surprise = item.actual - item.estimate;
                          const surprisePct = item.estimate !== 0 ? (surprise / Math.abs(item.estimate)) * 100 : 0;
                          return (
                            <tr key={idx}>
                              <td>{item.date || `Q${idx + 1}`}</td>
                              <td style={{ fontWeight: 600 }}>${item.actual?.toFixed(2) || "0.00"}</td>
                              <td>${item.estimate?.toFixed(2) || "0.00"}</td>
                              <td style={{ color: surprise >= 0 ? "var(--color-invest)" : "var(--color-pass)", fontWeight: 600 }}>
                                {surprise >= 0 ? "+" : ""}${surprise?.toFixed(2) || "0.00"} ({surprisePct >= 0 ? "+" : ""}{surprisePct?.toFixed(1)}%)
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SENTIMENT & NEWS */}
          {activeTab === "sentiment" && news && (
            <div>
              <h2 className="section-title">
                <Newspaper style={{ width: "20px", height: "20px", color: "var(--primary)" }} /> News Analysis & Sentiment
              </h2>

              {analysis && (
                <div className="sentiment-highlights" style={{ marginBottom: "2rem" }}>
                  <div className="catalysts-box">
                    <h3>Growth Catalysts & Moat Analysis</h3>
                    <ul className="bullet-list">
                      <li>{analysis.details.growthReasoning}</li>
                      <li>{analysis.details.moatReasoning}</li>
                    </ul>
                  </div>

                  <div className="risks-box">
                    <h3>Identified Risks & Headwinds</h3>
                    <ul className="bullet-list">
                      <li>{analysis.details.riskReasoning}</li>
                      <li>{analysis.details.valuationReasoning}</li>
                    </ul>
                  </div>
                </div>
              )}

              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.75rem" }}>Latest Intelligence Feed</h3>
              <div className="news-feed">
                {news.map((item, idx) => (
                  <div key={idx} className="news-card">
                    <div className="news-meta">
                      <span>{item.publisher}</span>
                      <span>{item.providerPublishTime ? new Date(item.providerPublishTime).toLocaleDateString() : ""}</span>
                    </div>
                    <a 
                      href={item.link} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="news-title-link"
                    >
                      {item.title}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: COMPETITORS */}
          {activeTab === "competitors" && competitors.length > 0 && (
            <div>
              <h2 className="section-title">
                <ArrowRightLeft style={{ width: "20px", height: "20px", color: "var(--primary)" }} /> Competitor Landscape
              </h2>
              
              <div className="table-container">
                <table className="premium-table">
                  <thead>
                    <tr>
                      <th>Ticker</th>
                      <th>Company Name</th>
                      <th>Market Cap</th>
                      <th>P/E Ratio</th>
                      <th>Operating Margin</th>
                      <th>Revenue Growth</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* The Target Company */}
                    <tr style={{ background: "rgba(99, 102, 241, 0.08)", borderLeft: "4px solid var(--primary)" }}>
                      <td style={{ fontWeight: 700, color: "var(--secondary)" }}>{profile.ticker}</td>
                      <td style={{ fontWeight: 600 }}>{profile.name} (Target)</td>
                      <td>{formatCompactNumber(financials?.metrics.marketCap)}</td>
                      <td>{financials?.metrics.peRatio?.toFixed(2) || "N/A"}</td>
                      <td>{formatPercent(financials?.metrics.operatingMargin)}</td>
                      <td>{formatPercent(financials?.metrics.revenueGrowth)}</td>
                    </tr>

                    {/* Competitors */}
                    {competitors.map((comp, idx) => (
                      <tr key={idx}>
                        <td style={{ fontWeight: 600 }}>{comp.ticker}</td>
                        <td>{comp.name}</td>
                        <td>{formatCompactNumber(comp.marketCap)}</td>
                        <td>{comp.peRatio?.toFixed(2) || "N/A"}</td>
                        <td>{formatPercent(comp.operatingMargin)}</td>
                        <td>{formatPercent(comp.revenueGrowth)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <CompetitorsMarginChart 
                target={{
                  ticker: profile.ticker,
                  name: profile.name,
                  operatingMargin: financials?.metrics.operatingMargin,
                  revenueGrowth: financials?.metrics.revenueGrowth
                }}
                competitors={competitors}
              />

              {analysis && (
                <div style={{ marginTop: "1.5rem", background: "rgba(255,255,255,0.01)", border: "1px dashed var(--border-color)", padding: "1.25rem", borderRadius: "12px" }}>
                  <h4 style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--color-text-secondary)", marginBottom: "0.5rem" }}>
                    Valuation & Positioning Summary
                  </h4>
                  <p style={{ fontSize: "0.9rem", color: "var(--color-text-muted)", lineHeight: 1.5 }}>
                    {analysis.details.valuationReasoning} {analysis.details.healthReasoning}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: LOGS */}
          {activeTab === "logs" && (
            <div style={{ padding: "0.5rem 0" }}>
              <AgentLogs logs={logs} isAnalyzing={isAnalyzing} />
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
