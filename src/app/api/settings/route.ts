import { NextResponse } from "next/server";
import { SettingsPatch } from "@/lib/schemas";
import { getSettings, saveSettings } from "@/lib/store";

export async function GET() {
  return NextResponse.json({ settings: await getSettings() });
}

export async function PATCH(req: Request) {
  const parsed = SettingsPatch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid settings" }, { status: 400 });
  }
  const settings = await saveSettings(parsed.data);
  return NextResponse.json({ settings });
}
