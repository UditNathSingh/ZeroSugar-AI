import { createClient } from "@/lib/supabase/server";
import {
  MAX_UPLOAD_BYTES,
  validateMagicBytes,
} from "@/lib/storage/magic-bytes";
import {
  buildSafeUploadKey,
  getR2Config,
  getR2ObjectExpiryIso,
} from "@/lib/storage/r2";
import { chunkTextForRag } from "@/lib/storage/chunking";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return Response.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return Response.json({ error: "Expected multipart form data" }, { status: 400 });
  }

  const file = formData.get("file");
  const conversationIdRaw = formData.get("conversationId");
  const extractedTextRaw = formData.get("extractedText");

  if (!(file instanceof File)) {
    return Response.json({ error: "Missing file" }, { status: 400 });
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return Response.json(
      { error: "File size must be between 1 byte and 5 MB." },
      { status: 400 }
    );
  }

  const headerBytes = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  const check = validateMagicBytes(headerBytes);
  if (!check.valid || !check.mimeType || !check.extension) {
    return Response.json(
      { error: check.reason ?? "Invalid file format." },
      { status: 400 }
    );
  }

  const r2ObjectKey = buildSafeUploadKey(user.id, check.extension);
  const expiresAt = getR2ObjectExpiryIso(7);
  const extractedText =
    typeof extractedTextRaw === "string" ? extractedTextRaw.slice(0, 100_000) : null;
  const ragChunks = extractedText ? chunkTextForRag(extractedText) : [];

  const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  let conversationId: string | null = null;
  if (typeof conversationIdRaw === "string" && conversationIdRaw.trim()) {
    if (!UUID_RE.test(conversationIdRaw.trim())) {
      return Response.json(
        { error: "Invalid conversationId format." },
        { status: 400 }
      );
    }
    conversationId = conversationIdRaw.trim();
  }

  const { data: record, error } = await supabase
    .from("attachments")
    .insert({
      user_id: user.id,
      conversation_id: conversationId,
      file_name: file.name.slice(0, 200),
      r2_object_key: r2ObjectKey,
      mime_type: check.mimeType,
      size_bytes: file.size,
      extracted_text: extractedText,
      expires_at: expiresAt,
    })
    .select("id, file_name, mime_type, size_bytes, r2_object_key, expires_at")
    .single();

  if (error) {
    return Response.json(
      { error: "Failed to save attachment metadata." },
      { status: 500 }
    );
  }

  return Response.json(
    {
      attachment: record,
      ragChunkCount: ragChunks.length,
      r2Configured: Boolean(getR2Config()),
      retentionNotice: "Files auto-delete after 7 days.",
    },
    { status: 201 }
  );
}
