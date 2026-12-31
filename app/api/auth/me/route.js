import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export async function GET(request) {
  const session = await getSession(request);
  if (!session || !session.sub) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  return NextResponse.json(
    {
      user: {
        id: Number(session.sub),
        name: session.name,
        email: session.email,
        role: session.role || "user",
      },
    },
    { status: 200 }
  );
}
