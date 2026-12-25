"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { findDocument } from "@/lib/documents";
import { fileToContent, MAX_FILE_SIZE } from "@/lib/importFile";
import { canEdit, canResolve, getRole } from "@/lib/permissions";

// every action checks the user on the server, never trust the browser

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("userId");
  redirect("/login");
}

export async function createDocument() {
  const user = await getUser();
  const doc = await db.document.create({ data: { ownerId: user.id } });
  redirect(`/docs/${doc.id}`);
}

export async function importDocument(formData: FormData) {
  const user = await getUser();
  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) redirect("/?error=nofile");
  if (file.size > MAX_FILE_SIZE) redirect("/?error=toobig");

  let content;
  try {
    content = await fileToContent(file.name, Buffer.from(await file.arrayBuffer()));
  } catch {
    redirect("/?error=badfile");
  }

  const doc = await db.document.create({
    data: {
      ownerId: user.id,
      title: file.name.replace(/\.(txt|md|docx)$/i, ""),
      content: content as Prisma.InputJsonValue,
    },
  });
  redirect(`/docs/${doc.id}`);
}

export async function renameDocument(formData: FormData) {
  const user = await getUser();
  const id = String(formData.get("id"));
  const title = String(formData.get("title")).trim() || "Untitled";

  // ownerId makes sure only the owner can rename
  await db.document.updateMany({ where: { id, ownerId: user.id }, data: { title } });
  revalidatePath(`/docs/${id}`);
}

export async function deleteDocument(formData: FormData) {
  const user = await getUser();
  const id = String(formData.get("id"));
  await db.document.deleteMany({ where: { id, ownerId: user.id } });
  revalidatePath("/");
}

// called by the editor. "version" is the version the browser started from
export async function saveDocument(id: string, content: string, version: number) {
  const user = await getUser();
  const found = await findDocument(id, user.id);
  if (!found || !canEdit(found.role)) return { ok: false as const, reason: "denied" };

  // updates only if nobody else saved in the meantime
  const result = await db.document.updateMany({
    where: { id, version },
    data: { content: JSON.parse(content), version: version + 1 },
  });
  if (result.count === 0) return { ok: false as const, reason: "conflict" };

  revalidatePath(`/docs/${id}`);
  return { ok: true as const, version: version + 1 };
}

export async function saveVersion(id: string) {
  const user = await getUser();
  const found = await findDocument(id, user.id);
  if (!found || !canEdit(found.role) || !found.doc.content) return;

  await db.version.create({
    data: { documentId: id, content: found.doc.content as Prisma.InputJsonValue },
  });
  revalidatePath(`/docs/${id}`);
}

export async function restoreVersion(formData: FormData) {
  const user = await getUser();
  const id = String(formData.get("id"));
  const found = await findDocument(id, user.id);
  if (!found || !canEdit(found.role)) return;

  const old = await db.version.findFirst({
    where: { id: String(formData.get("versionId")), documentId: id },
  });
  if (!old) return;

  // keep a copy of the current text, so a restore can be undone
  if (found.doc.content) {
    await db.version.create({
      data: { documentId: id, content: found.doc.content as Prisma.InputJsonValue },
    });
  }

  await db.document.update({
    where: { id },
    data: { content: old.content as Prisma.InputJsonValue, version: { increment: 1 } },
  });
  redirect(`/docs/${id}?restored=${Date.now()}`);
}

export async function shareDocument(formData: FormData) {
  const user = await getUser();
  const id = String(formData.get("id"));
  const email = String(formData.get("email")).trim().toLowerCase();
  const role = formData.get("role") === "editor" ? "editor" : "viewer";

  const doc = await db.document.findFirst({ where: { id, ownerId: user.id } });
  if (!doc) return;

  const other = await db.user.findUnique({ where: { email } });
  if (!other || other.id === user.id) redirect(`/docs/${id}?error=share`);

  await db.share.upsert({
    where: { documentId_userId: { documentId: id, userId: other.id } },
    update: { role },
    create: { documentId: id, userId: other.id, role },
  });
  redirect(`/docs/${id}`);
}

export async function removeShare(formData: FormData) {
  const user = await getUser();
  const id = String(formData.get("id"));
  const userId = String(formData.get("userId"));

  // "document: { ownerId }" means only the owner can remove access
  await db.share.deleteMany({
    where: { documentId: id, userId, document: { ownerId: user.id } },
  });
  revalidatePath(`/docs/${id}`);
}

export async function addComment(formData: FormData) {
  const user = await getUser();
  const id = String(formData.get("id"));
  const text = String(formData.get("text")).trim().slice(0, 500);

  // anyone with access may comment, including viewers
  const found = await findDocument(id, user.id);
  if (!found || !text) return;

  await db.comment.create({ data: { documentId: id, userId: user.id, text } });
  revalidatePath(`/docs/${id}`);
}

export async function resolveComment(formData: FormData) {
  const user = await getUser();
  const id = String(formData.get("id"));
  const found = await findDocument(id, user.id);
  const comment = found?.doc.comments.find((c) => c.id === formData.get("commentId"));
  if (!found || !comment || !canResolve(found.role, comment.userId === user.id)) return;

  await db.comment.update({ where: { id: comment.id }, data: { resolved: true } });
  revalidatePath(`/docs/${id}`);
}

// records "I am here" and returns the names of others seen recently
export async function pingPresence(id: string) {
  const user = await getUser();
  // load only what the access check needs, because this runs every 10 seconds
  const doc = await db.document.findUnique({
    where: { id },
    select: { ownerId: true, shares: { select: { userId: true, role: true } } },
  });
  if (!doc || !getRole(doc, user.id)) return [];

  await db.presence.upsert({
    where: { documentId_userId: { documentId: id, userId: user.id } },
    update: { seenAt: new Date() },
    create: { documentId: id, userId: user.id },
  });

  const others = await db.presence.findMany({
    where: {
      documentId: id,
      userId: { not: user.id },
      seenAt: { gt: new Date(Date.now() - 25_000) }, // last 25 seconds
    },
    include: { user: true },
  });

  // leave out people whose access was removed
  return others.filter((p) => getRole(doc, p.userId)).map((p) => p.user.name);
}
