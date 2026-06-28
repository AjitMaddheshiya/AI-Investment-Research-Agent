import { agent } from "./agent/graph";

async function runTest() {
  console.log("Starting local agent integration test...");
  
  // Set mock variables since we are testing compilation and structural flow
  const company = "Apple";
  const apiKey = process.env.GEMINI_API_KEY || "MOCK_KEY";
  const provider = "gemini";

  try {
    const stream = await agent.stream(
      { companyName: company },
      {
        configurable: {
          provider: provider,
          apiKey: apiKey,
          modelName: "gemini-1.5-flash",
        },
        streamMode: "updates",
      }
    );

    console.log("Graph stream initialized. Reading steps...\n");

    for await (const update of stream) {
      const nodeName = Object.keys(update)[0];
      const output = (update as any)[nodeName];
      console.log(`[Node: ${nodeName}]`);
      if (output.ticker) console.log(`  Ticker: ${output.ticker}`);
      if (output.profile) console.log(`  Name: ${output.profile.name}`);
      if (output.financials) console.log(`  Market Cap: ${output.financials.metrics.marketCap}`);
      if (output.logs) console.log(`  New Logs: ${output.logs[output.logs.length - 1]}`);
      console.log("-----------------------------------------");
    }

    console.log("\n✅ Integration test finished successfully (flow validation completed)!");
  } catch (error) {
    console.error("❌ Integration test error:", error);
  }
}

runTest();
