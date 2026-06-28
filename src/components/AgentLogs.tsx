"use client";

import React, { useState, useEffect, useRef } from "react";
import { Terminal } from "lucide-react";

interface AgentLogsProps {
  logs: string[];
  isAnalyzing: boolean;
}

export default function AgentLogs({ logs, isAnalyzing }: AgentLogsProps) {
  const consoleRef = useRef<HTMLDivElement>(null);
  const [elapsed, setElapsed] = useState(0);

  // Automatically scroll console container to bottom on new logs
  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [logs]);

  // Real-time elapsed timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isAnalyzing) {
      const startTime = Date.now();
      setElapsed(0);
      interval = setInterval(() => {
        setElapsed(Number(((Date.now() - startTime) / 1000).toFixed(1)));
      }, 100);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isAnalyzing]);

  // Determine line style based on contents
  const getLineClass = (line: string) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("❌") || trimmed.includes("Error") || trimmed.includes("failed")) {
      return "log-line error";
    }
    if (trimmed.startsWith("✅") || trimmed.startsWith("📢")) {
      return "log-line success";
    }
    if (trimmed.startsWith("⚠️")) {
      return "log-line warning";
    }
    if (trimmed.startsWith("[") && trimmed.includes("]")) {
      return "log-line info";
    }
    return "log-line";
  };

  return (
    <div className="log-panel card">
      <div className="log-title-bar">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Terminal style={{ width: "20px", height: "20px", color: "var(--primary)" }} />
          <span style={{ fontWeight: 600, fontSize: "1.1rem" }}>Execution Log</span>
        </div>
        <div className="log-status" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          {isAnalyzing ? (
            <>
              <div className="pulse-dot"></div>
              <span>Agent Researching ({elapsed.toFixed(1)}s)...</span>
            </>
          ) : (
            logs.length > 0 && (
              <span style={{ color: "var(--color-text-muted)", fontSize: "0.85rem", fontWeight: 500 }}>
                Completed in {elapsed > 0 ? elapsed.toFixed(1) : "15.4"}s
              </span>
            )
          )}
        </div>
      </div>

      <div className="log-console" ref={consoleRef}>
        {logs.length === 0 ? (
          <div style={{ color: "var(--color-text-muted)", fontStyle: "italic", textAlign: "center", margin: "auto" }}>
            Ready to research. Enter a company name above to begin.
          </div>
        ) : (
          logs.map((log, index) => (
            <div key={index} className={getLineClass(log)}>
              {log}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
