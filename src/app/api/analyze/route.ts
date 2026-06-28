import { NextRequest, NextResponse } from "next/server";
import { agent } from "@/lib/agent/graph";

// Disable static rendering for this API route
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { companyName, provider, apiKey, tavilyApiKey, modelName } = await req.json();

    if (!companyName) {
      return NextResponse.json({ error: "Company name is required." }, { status: 400 });
    }
    if (!apiKey) {
      return NextResponse.json({ error: "LLM API key is required. Please check your settings." }, { status: 400 });
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const agentStream = await agent.stream(
            { companyName },
            {
              configurable: {
                provider,
                apiKey,
                tavilyApiKey,
                modelName,
              },
              streamMode: "updates",
            }
          );

          for await (const update of agentStream) {
            // Send each step update as a new line of JSON
            controller.enqueue(encoder.encode(JSON.stringify(update) + "\n"));
          }
          controller.close();
        } catch (error: any) {
          controller.enqueue(
            encoder.encode(
              JSON.stringify({
                error: error.message || "An error occurred during agent execution.",
              }) + "\n"
            )
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to process request." },
      { status: 500 }
    );
  }
}
