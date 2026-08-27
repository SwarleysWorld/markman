import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { buildDocxBuffer } from "@/lib/export/docx";
import { renderPdfBuffer } from "@/lib/export/pdf";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const { id } = await params;
  const analysis = await prisma.analysis.findUnique({ where: { id } });
  if (!analysis || analysis.userId !== user.id) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const format = new URL(request.url).searchParams.get("format");
  if (format !== "pdf" && format !== "docx") {
    return NextResponse.json({ error: "format must be 'pdf' or 'docx'." }, { status: 400 });
  }

  const buffer = format === "pdf" ? await renderPdfBuffer(analysis) : await buildDocxBuffer(analysis);
  const contentType =
    format === "pdf"
      ? "application/pdf"
      : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="markman-${id}.${format}"`,
    },
  });
}
