import { NextResponse } from "next/server";
import { endCurrentSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  await endCurrentSession();
  return NextResponse.json({ ok: true });
}
