"use client";

import React, { useState, useEffect } from "react";
import { Search, Settings, ShieldAlert, BarChart2 } from "lucide-react";
import KeySettings from "@/components/KeySettings";
import Dashboard from "@/components/Dashboard";
import { AgentStateType } from "@/lib/agent/state";
import confetti from "canvas-confetti";

export default function Home() {
  const [companyName, setCompanyName] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasConfig, setHasConfig] = useState(false);

  const [agentState, setAgentState] = useState<AgentStateType>({
    companyName: "",
    ticker: "",
    profile: undefined as any,
    financials: undefined as any,
    news: [],
    competitors: [],
    logs: [],
    analysis: undefined as any,
  });

  // Check if API keys are configured in local storage or process.env on load
  useEffect(() => {
    // Automatically migrate users off deprecated/rate-limited models
    if (typeof window !== "undefined") {
      const storedModel = localStorage.getItem("agent_model");
      if (storedModel === "gemini-1.5-flash" || storedModel === "gemini-2.5-flash") {
        localStorage.setItem("agent_model", "gemini-2.0-flash");
      }
    }

    const provider = localStorage.getItem("agent_provider") || process.env.NEXT_PUBLIC_AGENT_PROVIDER;
    const geminiKey = localStorage.getItem("agent_gemini_key") || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    const openaiKey = localStorage.getItem("agent_openai_key") || process.env.NEXT_PUBLIC_OPENAI_API_KEY;
    
    const configExists = !!(
      provider && 
      ((provider === "gemini" && geminiKey) || (provider === "openai" && openaiKey))
    );
    setHasConfig(configExists);

    // Open settings by default if no config is found
    if (!configExists) {
      setIsSettingsOpen(true);
    }
  }, []);

  const handleConfigSave = () => {
    setHasConfig(true);
    setError(null);
  };

  const startAnalysis = async (e?: React.FormEvent, presetName?: string) => {
    if (e) e.preventDefault();
    
    const targetName = presetName || companyName;
    if (!targetName.trim()) return;

    if (presetName) {
      setCompanyName(presetName);
    }

    const savedProvider = (localStorage.getItem("agent_provider") || process.env.NEXT_PUBLIC_AGENT_PROVIDER || "gemini") as "gemini" | "openai";
    const geminiKey = localStorage.getItem("agent_gemini_key") || process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";
    const openaiKey = localStorage.getItem("agent_openai_key") || process.env.NEXT_PUBLIC_OPENAI_API_KEY || "";
    const tavilyKey = localStorage.getItem("agent_tavily_key") || process.env.NEXT_PUBLIC_TAVILY_API_KEY || "";
    const savedModel = localStorage.getItem("agent_model") || process.env.NEXT_PUBLIC_AGENT_MODEL || "";

    if (!savedProvider || (savedProvider === "gemini" && !geminiKey) || (savedProvider === "openai" && !openaiKey)) {
      setIsSettingsOpen(true);
      setError("Please configure your API keys in settings before launching the agent.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    
    // Reset state
    setAgentState({
      companyName: targetName.trim(),
      ticker: "",
      profile: undefined as any,
      financials: undefined as any,
      news: [],
      competitors: [],
      logs: [],
      analysis: undefined as any,
    });

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: targetName.trim(),
          provider: savedProvider,
          apiKey: savedProvider === "gemini" ? geminiKey : openaiKey,
          tavilyApiKey: tavilyKey,
          modelName: savedModel,
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to start analysis.");
      }

      if (!response.body) {
        throw new Error("Response body is not readable.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const update = JSON.parse(line);
            
            if (update.error) {
              throw new Error(update.error);
            }

            const nodeName = Object.keys(update)[0];
            const nodeOutput = update[nodeName];

            if (nodeOutput) {
              setAgentState((prev) => {
                const next = { ...prev };
                if (nodeOutput.ticker) next.ticker = nodeOutput.ticker;
                if (nodeOutput.profile) next.profile = nodeOutput.profile;
                if (nodeOutput.financials) next.financials = nodeOutput.financials;
                if (nodeOutput.news) next.news = nodeOutput.news;
                if (nodeOutput.competitors) next.competitors = nodeOutput.competitors;
                
                // Append logs
                if (nodeOutput.logs && Array.isArray(nodeOutput.logs)) {
                  // Only add logs that aren't already present
                  const existingLogs = new Set(prev.logs);
                  const newLogs = nodeOutput.logs.filter((l: string) => !existingLogs.has(l));
                  next.logs = [...prev.logs, ...newLogs];
                }

                // Handle final recommendation analysis
                if (nodeOutput.analysis) {
                  next.analysis = nodeOutput.analysis;
                  
                  // Explode confetti on INVEST recommendation
                  if (nodeOutput.analysis.recommendation === "INVEST") {
                    confetti({
                      particleCount: 150,
                      spread: 80,
                      origin: { y: 0.6 }
                    });
                  }
                }
                return next;
              });
            }
          } catch (err: any) {
            console.error("Parse error on stream chunk:", err);
            setError(err.message || "Failed to stream analysis results.");
          }
        }
      }
    } catch (err: any) {
      console.error("Analysis error:", err);
      setError(err.message || "An unexpected error occurred during analysis.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const presets = [
    { name: "Apple", query: "Apple Inc." },
    { name: "Tesla", query: "Tesla Inc." },
    { name: "Nvidia", query: "NVIDIA Corporation" },
    { name: "Microsoft", query: "Microsoft Corporation" }
  ];

  return (
    <div className="container">
      {/* Top Navigation */}
      <header className="navbar">
        <div className="brand">
          <BarChart2 className="brand-icon" />
          <span>Capitalline Invest</span>
        </div>
        <div className="nav-actions">
          <button 
            className="btn btn-secondary" 
            onClick={() => setIsSettingsOpen(true)}
            style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
          >
            <Settings style={{ width: "16px", height: "16px" }} />
            Configure Keys
          </button>
        </div>
      </header>

      {/* Main Form */}
      <section className="search-widget">
        <h1>AI Investment Research Agent</h1>
        <p>
          Leverage real-time financial data, sentiment analysis, and competitor benchmarks with a multi-node LangGraph agent.
        </p>

        <form onSubmit={(e) => startAnalysis(e)} className="search-form">
          <input
            type="text"
            className="search-input"
            placeholder="Search company (e.g. Tesla, Apple, NVDA)..."
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            disabled={isAnalyzing}
          />
          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={isAnalyzing || !companyName.trim()}
          >
            <Search style={{ width: "18px", height: "18px" }} />
            {isAnalyzing ? "Researching..." : "Analyze"}
          </button>
        </form>

        {/* Preset Company Badges */}
        <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", marginTop: "1rem", flexWrap: "wrap" }}>
          {presets.map((p, idx) => (
            <button
              key={idx}
              className="btn btn-secondary"
              style={{ padding: "0.4rem 0.9rem", fontSize: "0.85rem", borderRadius: "20px" }}
              onClick={(e) => startAnalysis(e, p.query)}
              disabled={isAnalyzing}
            >
              {p.name}
            </button>
          ))}
        </div>
      </section>

      {/* Alert Error Box */}
      {error && (
        <div className="card" style={{ maxWidth: "750px", margin: "0 auto 2rem auto", border: "1px solid var(--color-pass)", background: "rgba(244, 63, 94, 0.05)", display: "flex", gap: "1rem", alignItems: "flex-start" }}>
          <ShieldAlert style={{ width: "24px", height: "24px", color: "var(--color-pass)", flexShrink: 0 }} />
          <div>
            <h4 style={{ color: "var(--color-pass)", fontWeight: 700, marginBottom: "0.25rem" }}>Analysis Interrupted</h4>
            <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>{error}</p>
          </div>
        </div>
      )}

      {/* Main Dashboard Results */}
      <main>
        {(agentState.profile || agentState.logs.length > 0) && (
          <Dashboard stateData={agentState} isAnalyzing={isAnalyzing} />
        )}
      </main>

      {/* Configuration Settings Modal */}
      <KeySettings
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleConfigSave}
      />
    </div>
  );
}
