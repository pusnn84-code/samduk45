import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "../../../../src/features/auth/http-session";
import { getDb, rows, sql } from "../../../../src/features/pastoral/db";
import { checkOrigin, readLimited, ReportError } from "../../../../src/features/pastoral/policy";

export const dynamic = "force-dynamic";
const CHUNK = 2 * 1024 * 1024;
const LIMIT = 25 * 1024 * 1024;
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const json = (value: unknown, status = 200) => NextResponse.json(value, { status, headers });
const integer = (s: string | null, min: number, max: number) => s !== null && /^\d+$/.test(s) && Number.isSafeInteger(Number(s)) && Number(s) >= min && Number(s) <= max ? Number(s) : null;
function failure(e: unknown) {
  if (e instanceof ReportError) return json({ code: e.code }, e.status);
  console.warn("SUPPLEMENTARY_HYMNAL_REQUEST_FAILED");
  return json({ code: "UNAVAILABLE" }, 503);
}

export async function GET(request: Request) {
  try {
    if (!(await getCurrentSessionUser())) return json({ code: "UNAUTHORIZED" }, 401);
    const query = new URL(request.url).searchParams;
    const id = query.get("id");
    if (!id) {
      const [file] = await rows<{ id: string; size: number }>(getDb(), sql`
        select id,byte_size as size from prayer_app.supplementary_hymnal_uploads
        where published_at is not null order by published_at desc,id desc limit 1`);
      return json({ file: file ? { ...file, parts: Math.ceil(file.size / CHUNK) } : null });
    }
    const part = integer(query.get("part"), 0, 12);
    if (!z.uuid().safeParse(id).success || part === null) return json({ code: "INVALID_INPUT" }, 400);
    const [chunk] = await rows<{ data: Buffer }>(getDb(), sql`
      select c.data from prayer_app.supplementary_hymnal_chunks c join prayer_app.supplementary_hymnal_uploads u on u.id=c.upload_id
      where u.id=${id}::uuid and u.published_at is not null and c.part=${part}`);
    if (!chunk) return json({ code: "NOT_FOUND" }, 404);
    return new Response(new Uint8Array(chunk.data), { headers: { ...headers, "Content-Type": "application/octet-stream" } });
  } catch (e) { return failure(e); }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentSessionUser();
    if (!user) return json({ code: "UNAUTHORIZED" }, 401);
    if (user.role !== "admin") return json({ code: "FORBIDDEN" }, 403);
    checkOrigin(request);
    const query = new URL(request.url).searchParams;
    const id = query.get("id");
    const size = integer(query.get("size"), 5, LIMIT);
    const part = integer(query.get("part"), 0, 12);
    if (!id || !z.uuid().safeParse(id).success || size === null || part === null) return json({ code: "INVALID_INPUT" }, 400);
    const count = Math.ceil(size / CHUNK);
    if (part >= count) return json({ code: "INVALID_PART" }, 400);
    if (!request.headers.get("content-type")?.startsWith("application/octet-stream")) return json({ code: "INVALID_CONTENT_TYPE" }, 415);
    const bytes = await readLimited(request, CHUNK);
    if (bytes.length !== Math.min(CHUNK, size - part * CHUNK)) return json({ code: "INVALID_SIZE" }, 400);
    if (part === 0 && new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") return json({ code: "INVALID_PDF" }, 400);
    return await getDb().transaction(async tx => {
      if (part === 0) {
        await tx.execute(sql`delete from prayer_app.supplementary_hymnal_uploads where author_user_id=${user.id}::uuid and published_at is null and created_at<now()-interval '1 day'`);
        await tx.execute(sql`insert into prayer_app.supplementary_hymnal_uploads(id,author_user_id,byte_size) values(${id}::uuid,${user.id}::uuid,${size}) on conflict(id) do nothing`);
      }
      const [upload] = await rows<{ author: string; size: number; published: string | null }>(tx, sql`
        select author_user_id as author,byte_size as size,published_at::text as published from prayer_app.supplementary_hymnal_uploads where id=${id}::uuid for update`);
      if (!upload || upload.author !== user.id || upload.size !== size) return json({ code: "INVALID_UPLOAD" }, 409);
      if (upload.published) return json({ published: true });
      await tx.execute(sql`insert into prayer_app.supplementary_hymnal_chunks(upload_id,part,data)
        values(${id}::uuid,${part},decode(${Buffer.from(bytes).toString("base64")},'base64'))
        on conflict(upload_id,part) do update set data=excluded.data`);
      const [received] = await rows<{ count: number; size: number }>(tx, sql`select count(*)::int as count,coalesce(sum(octet_length(data)),0)::int as size from prayer_app.supplementary_hymnal_chunks where upload_id=${id}::uuid`);
      const published = received.count === count && received.size === size;
      if (published) await tx.execute(sql`update prayer_app.supplementary_hymnal_uploads set published_at=now() where id=${id}::uuid`);
      return json({ published });
    });
  } catch (e) { return failure(e); }
}
