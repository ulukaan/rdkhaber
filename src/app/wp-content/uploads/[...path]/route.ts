import { NextResponse } from "next/server";
import { readLegacyWpUpload } from "@/lib/upload-path";
import { uploadedFileResponse } from "@/lib/upload-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ path: string[] }> };

export async function GET(_req: Request, { params }: Params) {
  const { path: parts } = await params;
  const rel = (parts ?? []).join("/");
  const file = await readLegacyWpUpload(`/wp-content/uploads/${rel}`);
  if (!file) {
    return new NextResponse("Not found", { status: 404 });
  }

  return uploadedFileResponse(file);
}
