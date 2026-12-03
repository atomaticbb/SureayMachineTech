import {
  appendRedirectQuery,
  getCategoryRedirect,
  isRetiredProductPath,
} from "../../shared/catalog-routing.ts";

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_FORM_BYTES = MAX_FILE_BYTES + 64 * 1024;
// Each encoded D1 value fits below the per-row limit. A multiple of three
// lets the individual base64 strings be joined into one mail attachment.
const CHUNK_BYTES = 384 * 1024;
const MAILBOX = /^[^\s,;<>@]+@[^\s,;<>@]+\.[^\s,;<>@]+$/;

class FormError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function errorResponse(message, status) {
  return Response.json({ success: false, message }, { status });
}

async function readForm(request) {
  const contentType = request.headers.get("Content-Type") || "";
  if (!/^multipart\/form-data\s*;/i.test(contentType)) {
    throw new FormError("Submit a multipart form.", 415);
  }
  if (Number(request.headers.get("Content-Length")) > MAX_FORM_BYTES) {
    throw new FormError("Attachment exceeds the upload limit.", 413);
  }
  if (!request.body) throw new FormError("Missing form data.");
  let size = 0;
  const limited = request.body.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      size += chunk.byteLength;
      if (size > MAX_FORM_BYTES) throw new Error("Form too large");
      controller.enqueue(chunk);
    },
  }));
  try {
    return await new Response(limited, { headers: { "Content-Type": contentType } }).formData();
  } catch {
    if (size > MAX_FORM_BYTES) throw new FormError("Attachment exceeds the upload limit.", 413);
    throw new FormError("Invalid multipart form.");
  }
}

function contactFields(form) {
  const limits = {
    name: 50, firstName: 50, lastName: 50, email: 254, phone: 100,
    company: 100, message: 1000, inquiryType: 200, productName: 200,
  };
  const fields = {};
  for (const [name, max] of Object.entries(limits)) {
    const [value = "", ...extra] = form.getAll(name);
    if (extra.length || typeof value !== "string" || value.trim().length > max) {
      throw new FormError(`Invalid ${name}.`);
    }
    fields[name] = value.trim();
  }
  if (!MAILBOX.test(fields.email) || !fields.message) {
    throw new FormError("Enter a valid email address and message.");
  }
  if (form.has("firstName") || form.has("lastName")) {
    if (!fields.firstName || !fields.lastName) throw new FormError("Enter both names.");
    fields.name = `${fields.firstName} ${fields.lastName}`;
  }
  return fields;
}

function checkFileType(name, bytes) {
  const ext = name.split(".").pop().toLowerCase();
  const header = String.fromCharCode(...bytes.subarray(0, 16));
  const matches = {
    pdf: header.startsWith("%PDF-"),
    dwg: /^AC10\d{2}/.test(header),
    jpg: header.startsWith("\xff\xd8\xff"),
    jpeg: header.startsWith("\xff\xd8\xff"),
    png: header.startsWith("\x89PNG\r\n\x1a\n"),
    gif: /^GIF8[79]a/.test(header),
    webp: header.startsWith("RIFF") && header.slice(8, 12) === "WEBP",
  };
  if (Object.hasOwn(matches, ext) && matches[ext]) return;
  if (["dxf", "stp", "step"].includes(ext)) {
    if (ext === "dxf" && header.startsWith("AutoCAD Binary D")) return;
    const sample = bytes.subarray(0, 4096);
    if (!sample.includes(0) && !Object.values(matches).some(Boolean) &&
        !header.startsWith("MZ") && !header.startsWith("PK") && !header.startsWith("\x7fELF")) return;
  }
  throw new FormError("Unsupported file or mismatched file extension.");
}

async function sha256(bytes) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(hash, byte => byte.toString(16).padStart(2, "0")).join("");
}

function encodeChunk(bytes) {
  if (typeof bytes.toBase64 === "function") return bytes.toBase64();
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}

async function attachment(form) {
  const [file, ...extra] = form.getAll("attachment");
  if (extra.length) throw new FormError("Submit one attachment.");
  if (!file) return null;
  if (typeof file === "string" || !file.size) throw new FormError("Invalid attachment.");
  if (file.size > MAX_FILE_BYTES) throw new FormError("Attachment exceeds 15 MiB.", 413);
  const name = file.name.split(/[\\/]/).pop();
  if (!name || name.length > 255 || /[\u0000-\u001f\u007f]/.test(name)) {
    throw new FormError("Invalid filename.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  checkFileType(name, bytes);
  const chunks = [];
  for (let i = 0; i < bytes.length; i += CHUNK_BYTES) {
    chunks.push(encodeChunk(bytes.subarray(i, i + CHUNK_BYTES)));
  }
  return { name, size: bytes.length, hash: await sha256(bytes), chunks };
}

async function storeInquiry(db, key, fields, file) {
  const id = crypto.randomUUID();
  const fingerprint = await sha256(new TextEncoder().encode(JSON.stringify([
    fields, file?.name ?? null, file?.hash ?? null,
  ])));
  const batch = [db.prepare(
    "INSERT INTO staging_inquiries (id,submission_key,fingerprint,fields_json,attachment_name,attachment_bytes,attachment_sha256) VALUES (?,?,?,?,?,?,?)"
  ).bind(id, key, fingerprint, JSON.stringify(fields), file?.name ?? null, file?.size ?? null, file?.hash ?? null)];
  for (const [seq, chunk] of (file?.chunks ?? []).entries()) {
    batch.push(db.prepare("INSERT INTO staging_attachment_chunks (inquiry_id,seq,body_base64) VALUES (?,?,?)")
      .bind(id, seq, chunk));
  }
  batch.push(db.prepare("INSERT INTO staging_deliveries (inquiry_id,kind) VALUES (?,'sales'),(?,'receipt')").bind(id, id));
  try {
    await db.batch(batch);
    return { id, created: true };
  } catch (cause) {
    const existing = await db.prepare("SELECT id,fingerprint FROM staging_inquiries WHERE submission_key=?").bind(key).first();
    if (!existing) throw cause;
    if (existing.fingerprint !== fingerprint) throw new FormError("Submission key already used for different content.", 409);
    return { id: existing.id, created: false };
  }
}

async function deliver(env, id, kind, mailbox, fields, file) {
  if (!env.RESEND_API_KEY || !env.INQUIRY_FROM) return false;
  const db = env.INQUIRY_DB;
  // Use the same provider idempotency key for retries, within its 24-hour lifetime.
  const claim = await db.prepare(
    "UPDATE staging_deliveries SET state='sending', first_attempt_at=coalesce(first_attempt_at,unixepoch()), attempted_at=unixepoch() WHERE inquiry_id=? AND kind=? AND state<>'accepted' AND (state<>'sending' OR attempted_at<unixepoch()-300) AND (first_attempt_at IS NULL OR first_attempt_at>unixepoch()-82800)"
  ).bind(id, kind).run();
  if (!claim.meta.changes) {
    const state = await db.prepare("SELECT state FROM staging_deliveries WHERE inquiry_id=? AND kind=?").bind(id, kind).first("state");
    return state === "accepted";
  }
  const sales = kind === "sales";
  const message = {
    from: env.INQUIRY_FROM,
    to: [mailbox],
    subject: `[Sureay staging] ${sales ? "New inquiry" : "Inquiry received"} ${id}`,
    text: sales
      ? Object.entries(fields).filter(([, value]) => value).map(([key, value]) => `${key}: ${value}`).join("\n")
      : `We received your test inquiry. Reference: ${id}`,
  };
  if (sales && file) message.attachments = [{ filename: file.name, content: file.chunks.join("") }];
  let providerId = null;
  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST", redirect: "manual", signal: AbortSignal.timeout(15000),
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": `${id}/${kind}` },
      body: JSON.stringify(message),
    });
    if (result.ok) providerId = (await result.json()).id || null;
  } catch {
    // A lost acknowledgement can be retried with the original provider key.
  }
  await db.prepare("UPDATE staging_deliveries SET state=?,provider_id=? WHERE inquiry_id=? AND kind=? AND state='sending'")
    .bind(providerId ? "accepted" : "failed", providerId, id, kind).run();
  return Boolean(providerId);
}

async function contact(request, env) {
  const mailbox = (env.INQUIRY_SALES_RECIPIENTS || "").trim().toLowerCase();
  if (!env.INQUIRY_DB || !env.INQUIRY_RATE_LIMIT || !MAILBOX.test(mailbox)) {
    return errorResponse("Staging inquiry configuration is incomplete.", 503);
  }
  if (request.headers.has("Origin") && request.headers.get("Origin") !== new URL(request.url).origin) {
    return errorResponse("Invalid submission origin.", 403);
  }
  const result = await env.INQUIRY_RATE_LIMIT.limit({ key: request.headers.get("CF-Connecting-IP") || "unknown" });
  if (!result.success) return errorResponse("Too many submissions. Please try again later.", 429);
  const key = request.headers.get("Idempotency-Key") ?? crypto.randomUUID();
  if (!/^[a-zA-Z0-9._-]{1,128}$/.test(key)) throw new FormError("Invalid submission key.");
  const form = await readForm(request);
  const fields = contactFields(form);
  if (fields.email.toLowerCase() !== mailbox) {
    return errorResponse("Use the configured test email address.", 403);
  }
  const file = await attachment(form);
  const { id, created } = await storeInquiry(env.INQUIRY_DB, key, fields, file);
  const [sales] = await Promise.allSettled([
    deliver(env, id, "sales", mailbox, fields, file),
    deliver(env, id, "receipt", mailbox, fields, null),
  ]);
  const emailSent = sales.status === "fulfilled" && sales.value;
  return Response.json({
    success: true,
    message: emailSent ? "Inquiry saved and sales notification accepted." : "Inquiry saved. Sales email delivery is pending.",
    data: { contactId: id, emailSent },
  }, { status: created ? 201 : 200 });
}

async function publicPage(request, assets) {
  if (!assets) return errorResponse("Staging website assets are not available yet.", 503);
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  const lang = pathname.match(/^\/(en|es|fr|ru|vi|ar|pt|tr)(?=\/)/)?.[1];
  const canonical = lang ? pathname.slice(lang.length + 1) : pathname;
  const prefix = lang && lang !== "en" ? `/${lang}` : "";
  let destination = getCategoryRedirect(pathname);
  if (/^\/products\/wood-chipper-blades-(?:industrial|standard)$/.test(canonical)) {
    destination = prefix + "/products/wood-chipper-blades";
  } else if (/^\/products\/(?:factory-direct-shredder-blades|shredder-blades-direct)$/.test(canonical)) {
    destination = prefix + "/categories/shredder-blades";
  }
  if (destination) {
    return new Response(null, {
      status: 301,
      headers: { Location: appendRedirectQuery(destination, url.search) },
    });
  }

  const gone = isRetiredProductPath(pathname) ||
    /^\/(?:categories\/(?:battery-precision|metal-processing|cold-saw-blades)|products\/metal-cold-saw-blades)$/.test(canonical) ||
    (prefix && /^\/(?:news(?:\/.*)?|privacy-policy|terms)$/.test(canonical));
  if (!gone) {
    // The authenticated SPA has no prerendered files for these two entry points.
    url.pathname = pathname === "/admin" || pathname === "/admin/login" ? "/" : pathname;
    const asset = await assets.fetch(new Request(url, request));
    if (asset.status !== 404 || /\/[^/]+\.[^/]+$/.test(pathname)) return asset;
  }
  url.pathname = "/404";
  const page = await assets.fetch(new Request(url, request));
  return new Response(request.method === "HEAD" ? null : page.body, {
    status: gone ? 410 : 404,
    headers: page.headers,
  });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    let response;
    try {
      if (pathname === "/api/contact") {
        response = request.method === "POST" ? await contact(request, env) : errorResponse("Use POST.", 405);
      } else if (pathname === "/api/region" && request.method === "GET") {
        response = Response.json({ requiresConsent: true });
      } else if (pathname === "/robots.txt") {
        response = new Response("User-agent: *\nDisallow: /\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
      } else if (pathname === "/api" || pathname.startsWith("/api/")) {
        response = errorResponse("Unknown staging endpoint.", 404);
      } else {
        response = await publicPage(request, env.ASSETS);
      }
    } catch (error) {
      response = error instanceof FormError ? errorResponse(error.message, error.status) : errorResponse("Staging service temporarily unavailable.", 503);
    }
    const result = new Response(response.body, response);
    result.headers.set("X-Robots-Tag", "noindex, nofollow");
    if (pathname.startsWith("/api/")) result.headers.set("Cache-Control", "no-store");
    return result;
  },
};
