"use client";

import React, { useState, useEffect } from "react";
import { Settings, Eye, EyeOff, Save, X } from "lucide-react";

interface KeySettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: AgentConfig) => void;
}

export interface AgentConfig {
  provider: "gemini" | "openai";
  geminiKey: string;
  openaiKey: string;
  tavilyKey: string;
  modelName: string;
}

export default function KeySettings({ isOpen, onClose, onSave }: KeySettingsProps) {
  const [provider, setProvider] = useState<"gemini" | "openai">("gemini");
  const [geminiKey, setGeminiKey] = useState("");
  const [openaiKey, setOpenaiKey] = useState("");
  const [tavilyKey, setTavilyKey] = useState("");
  const [modelName, setModelName] = useState("gemini-2.0-flash");

  const [showGemini, setShowGemini] = useState(false);
  const [showOpenai, setShowOpenai] = useState(false);
  const [showTavily, setShowTavily] = useState(false);

  // Load from localStorage or process.env on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      // Automatically migrate users off deprecated/rate-limited models
      const storedModel = localStorage.getItem("agent_model");
      if (storedModel === "gemini-1.5-flash" || storedModel === "gemini-2.5-flash") {
        localStorage.setItem("agent_model", "gemini-2.0-flash");
      }

      const savedProvider = (localStorage.getItem("agent_provider") || process.env.NEXT_PUBLIC_AGENT_PROVIDER || "gemini") as "gemini" | "openai";
      const savedGemini = localStorage.getItem("agent_gemini_key") || process.env.NEXT_PUBLIC_GEMINI_API_KEY || "";
      const savedOpenai = localStorage.getItem("agent_openai_key") || process.env.NEXT_PUBLIC_OPENAI_API_KEY || "";
      const savedTavily = localStorage.getItem("agent_tavily_key") || process.env.NEXT_PUBLIC_TAVILY_API_KEY || "";
      const savedModel = localStorage.getItem("agent_model") || process.env.NEXT_PUBLIC_AGENT_MODEL || "";

      if (savedProvider) setProvider(savedProvider);
      if (savedGemini) setGeminiKey(savedGemini);
      if (savedOpenai) setOpenaiKey(savedOpenai);
      if (savedTavily) setTavilyKey(savedTavily);
      
      if (savedModel) {
        setModelName(savedModel);
      } else {
        setModelName(savedProvider === "openai" ? "gpt-4o-mini" : "gemini-2.0-flash");
      }
    }
  }, []);

  // Update default model name when provider changes if model was not manually set
  const handleProviderChange = (newProvider: "gemini" | "openai") => {
    setProvider(newProvider);
    if (newProvider === "openai") {
      setModelName("gpt-4o-mini");
    } else {
      setModelName("gemini-2.0-flash");
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Save to localStorage
    localStorage.setItem("agent_provider", provider);
    localStorage.setItem("agent_gemini_key", geminiKey);
    localStorage.setItem("agent_openai_key", openaiKey);
    localStorage.setItem("agent_tavily_key", tavilyKey);
    localStorage.setItem("agent_model", modelName);

    onSave({
      provider,
      geminiKey,
      openaiKey,
      tavilyKey,
      modelName,
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2 style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Settings className="brand-icon" style={{ width: "24px", height: "24px" }} />
            Configure Agent Settings
          </h2>
          <button className="modal-close" onClick={onClose}>
            <X style={{ width: "20px", height: "20px" }} />
          </button>
        </div>

        <form onSubmit={handleSave}>
          <div className="form-group">
            <label htmlFor="provider">LLM Provider</label>
            <select
              id="provider"
              className="form-control"
              value={provider}
              onChange={(e) => handleProviderChange(e.target.value as "gemini" | "openai")}
            >
              <option value="gemini">Google Gemini AI</option>
              <option value="openai">OpenAI</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="modelName">LLM Model Name</label>
            <input
              id="modelName"
              type="text"
              className="form-control"
              placeholder={provider === "openai" ? "gpt-4o-mini, gpt-4o" : "gemini-2.0-flash, gemini-2.5-flash"}
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              required
            />
          </div>

          {provider === "gemini" ? (
            <div className="form-group">
              <label htmlFor="geminiKey">Gemini API Key</label>
              <div style={{ position: "relative" }}>
                <input
                  id="geminiKey"
                  type={showGemini ? "text" : "password"}
                  className="form-control"
                  style={{ paddingRight: "3rem" }}
                  placeholder="AIzaSy..."
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowGemini(!showGemini)}
                  style={{
                    position: "absolute",
                    right: "1rem",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "transparent",
                    border: "none",
                    color: "var(--color-text-secondary)",
                    cursor: "pointer"
                  }}
                >
                  {showGemini ? <EyeOff style={{ width: "16px", height: "16px" }} /> : <Eye style={{ width: "16px", height: "16px" }} />}
                </button>
              </div>
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="openaiKey">OpenAI API Key</label>
              <div style={{ position: "relative" }}>
                <input
                  id="openaiKey"
                  type={showOpenai ? "text" : "password"}
                  className="form-control"
                  style={{ paddingRight: "3rem" }}
                  placeholder="sk-proj-..."
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowOpenai(!showOpenai)}
                  style={{
                    position: "absolute",
                    right: "1rem",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "transparent",
                    border: "none",
                    color: "var(--color-text-secondary)",
                    cursor: "pointer"
                  }}
                >
                  {showOpenai ? <EyeOff style={{ width: "16px", height: "16px" }} /> : <Eye style={{ width: "16px", height: "16px" }} />}
                </button>
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="tavilyKey">Tavily API Key (Optional for news lookup)</label>
            <div style={{ position: "relative" }}>
              <input
                id="tavilyKey"
                type={showTavily ? "text" : "password"}
                className="form-control"
                style={{ paddingRight: "3rem" }}
                placeholder="tvly-..."
                value={tavilyKey}
                onChange={(e) => setTavilyKey(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowTavily(!showTavily)}
                style={{
                  position: "absolute",
                  right: "1rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "transparent",
                  border: "none",
                  color: "var(--color-text-secondary)",
                  cursor: "pointer"
                }}
              >
                {showTavily ? <EyeOff style={{ width: "16px", height: "16px" }} /> : <Eye style={{ width: "16px", height: "16px" }} />}
              </button>
            </div>
            <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", marginTop: "0.25rem", display: "block" }}>
              If left blank, the agent will query Yahoo Finance directly for articles.
            </span>
          </div>

          <div style={{ display: "flex", gap: "0.75rem", marginTop: "2rem" }}>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              <Save style={{ width: "16px", height: "16px" }} />
              Save Configurations
            </button>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
