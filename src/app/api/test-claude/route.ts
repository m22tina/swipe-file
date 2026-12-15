import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";

/** Checks the Claude key without spending on a message: it lists the models the key can use. */
export async function POST() {
  const e = env();
  if (!e.anthropicKey) return NextResponse.json({ ok: false, error: "No Claude API key is set" }, { status: 400 });
  try {
    const client = new Anthropic({ apiKey: e.anthropicKey });
    const model = await client.models.retrieve(e.model);
    return NextResponse.json({ ok: true, model: model.display_name ?? e.model });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      return NextResponse.json({ ok: false, error: "Anthropic did not accept this key" }, { status: 400 });
    }
    if (err instanceof Anthropic.NotFoundError) {
      return NextResponse.json({ ok: false, error: `The key works, but the model ${e.model} is not available to it` }, { status: 400 });
    }
    if (err instanceof Anthropic.APIError) {
      return NextResponse.json({ ok: false, error: `Anthropic answered with HTTP ${err.status}` }, { status: 502 });
    }
    return NextResponse.json({ ok: false, error: "Could not reach Anthropic" }, { status: 502 });
  }
}
