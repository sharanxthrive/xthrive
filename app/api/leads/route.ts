import { NextRequest, NextResponse } from "next/server";

type LeadPayload = {
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  interest?: unknown;
  message?: unknown;
  location?: unknown;
  source?: unknown;
  page?: unknown;
};

const MAX_FIELD_LENGTH = 1000;

const LOCATION_NAMES: Record<string, string> = {
  hsr: "HSR Layout",
  indiranagar: "Indiranagar",
};

const cleanField = (value: unknown) => {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim().slice(0, MAX_FIELD_LENGTH);
};

export async function POST(request: NextRequest) {
  let payload: LeadPayload;

  try {
    payload = (await request.json()) as LeadPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const location = cleanField(payload.location);
  const locationName = Object.hasOwn(LOCATION_NAMES, location) ? LOCATION_NAMES[location] : "";
  const message = cleanField(payload.message);

  const lead = {
    name: cleanField(payload.name),
    phone: cleanField(payload.phone),
    email: cleanField(payload.email),
    interest: cleanField(payload.interest),
    location: locationName,
    // The gym is also written into the message so it shows even where the sheet has no "location" column.
    message: locationName ? `[${locationName}]${message ? ` ${message}` : ""}` : message,
    source: cleanField(payload.source) || "website",
    page: cleanField(payload.page),
    submittedAt: new Date().toISOString(),
  };

  if (!lead.name || !lead.phone || !lead.email || !lead.interest) {
    return NextResponse.json({ error: "Name, phone, email, and interest are required." }, { status: 400 });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
    return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
  }

  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;

  if (!webhookUrl) {
    return NextResponse.json({ error: "Google Sheets webhook is not configured." }, { status: 503 });
  }

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(lead),
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json({ error: "Google Sheets rejected the lead submission." }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not save lead to Google Sheets." }, { status: 502 });
  }
}
