import { NextRequest, NextResponse } from "next/server";
import { generatePdf } from "@/lib/pdf_generator";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      content = "",
      title = "Legal Document",
      docType = "summary",
      language = "en",
      fileName = "legal_document.pdf",
    } = body;

    const pdfBuffer = await generatePdf(
      String(content),
      String(title),
      docType,
      String(language)
    );

    const safeName = String(fileName).replace(/[^a-zA-Z0-9._-]/g, "_");
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Content-Length": String(pdfBuffer.length),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
