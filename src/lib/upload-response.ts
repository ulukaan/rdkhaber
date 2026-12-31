import { NextResponse } from "next/server";

type UploadedFile = { buffer: Buffer; mime: string };

/** Yüklenen dosyayı güvenli başlıklarla döndürür; SVG doğrudan açılırsa script çalışmaz. */
export function uploadedFileResponse(file: UploadedFile) {
  const headers = new Headers({
    "Content-Type": file.mime,
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  });

  if (file.mime === "image/svg+xml") {
    headers.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    headers.set("Content-Disposition", "inline");
  }

  return new NextResponse(new Uint8Array(file.buffer), { status: 200, headers });
}
