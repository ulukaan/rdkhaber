import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { csvCell } from "@/lib/csv";

export async function GET() {
  await requireRole(["ADMIN"]);
  const subscribers = await prisma.newsletterSubscriber.findMany({
    orderBy: { createdAt: "desc" },
  });

  const rows = [
    ["email", "name", "status", "source", "createdAt"].join(","),
    ...subscribers.map((s) =>
      [
        csvCell(s.email),
        csvCell(s.name ?? ""),
        csvCell(s.status),
        csvCell(s.source),
        csvCell(s.createdAt.toISOString()),
      ].join(","),
    ),
  ];

  return new NextResponse(`\uFEFF${rows.join("\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="bulten-aboneler.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
