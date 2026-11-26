import { opponentCrest } from "../../../../lib/team-crest";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const image = await opponentCrest(request.headers, id);
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image.image_data), {
    headers: {
      "Content-Type": image.image_type,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
