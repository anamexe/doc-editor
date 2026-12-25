import Link from "next/link";
import { notFound } from "next/navigation";
import { addComment, removeShare, renameDocument, resolveComment, restoreVersion, shareDocument } from "@/app/actions";
import Editor from "@/components/Editor";
import Presence from "@/components/Presence";
import { getUser } from "@/lib/auth";
import { findDocument } from "@/lib/documents";
import { canEdit, canResolve } from "@/lib/permissions";

export default async function DocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; restored?: string }>;
}) {
  const user = await getUser();
  const { id } = await params;
  const { error, restored } = await searchParams;

  const found = await findDocument(id, user.id);
  if (!found) notFound(); // no access looks the same as "does not exist"

  const { doc, role } = found;

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 print:p-0">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link href="/" className="text-sm font-medium text-indigo-600 hover:underline">← All documents</Link>
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs text-indigo-700">{user.name} · {role}</span>
      </div>

      <Presence id={doc.id} />

      {role === "owner" ? (
        <form action={renameDocument} className="mb-4 flex gap-2 print:hidden">
          <input type="hidden" name="id" value={doc.id} />
          <input key={doc.title} name="title" defaultValue={doc.title} className="input flex-1 !text-xl font-bold" />
          <button className="btn">Rename</button>
        </form>
      ) : (
        <h1 className="mb-4 text-2xl font-bold">{doc.title}</h1>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem] print:block">
        {/* the key reloads the editor after a version is restored */}
        <Editor
          key={`${doc.id}-${restored}`}
          id={doc.id}
          title={doc.title}
          content={doc.content}
          version={doc.version}
          editable={canEdit(role)}
        />

        <aside className="space-y-4 print:hidden">
          {role === "owner" && (
            <section className="card">
              <h2 className="heading">Share</h2>
              <form action={shareDocument} className="space-y-2">
                <input type="hidden" name="id" value={doc.id} />
                <input name="email" type="email" required placeholder="ravi@test.com" className="input w-full" />
                <div className="flex gap-2">
                  <select name="role" className="input flex-1">
                    <option value="viewer">Viewer</option>
                    <option value="editor">Editor</option>
                  </select>
                  <button className="btn-primary">Share</button>
                </div>
              </form>
              {error === "share" && <p className="mt-2 text-sm text-red-600">Enter the email of another existing user.</p>}

              {doc.shares.map((share) => (
                <form key={share.userId} action={removeShare} className="mt-3 flex items-center justify-between gap-2 text-sm">
                  <input type="hidden" name="id" value={doc.id} />
                  <input type="hidden" name="userId" value={share.userId} />
                  <span className="truncate">{share.user.email} ({share.role})</span>
                  <button className="cursor-pointer text-xs text-red-600 hover:underline">Remove</button>
                </form>
              ))}
            </section>
          )}

          <section className="card">
            <h2 className="heading">Comments</h2>
            {doc.comments.length === 0 && <p className="text-sm text-gray-500">No open comments.</p>}
            {doc.comments.map((comment) => (
              <form key={comment.id} action={resolveComment} className="mb-3 border-b border-gray-100 pb-2 text-sm">
                <input type="hidden" name="id" value={doc.id} />
                <input type="hidden" name="commentId" value={comment.id} />
                <p className="font-semibold">{comment.user.name}</p>
                <p className="whitespace-pre-wrap break-words">{comment.text}</p>
                <div className="mt-1 flex justify-between text-xs text-gray-400">
                  <span>{comment.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</span>
                  {canResolve(role, comment.userId === user.id) && (
                    <button className="cursor-pointer text-indigo-600 hover:underline">Resolve</button>
                  )}
                </div>
              </form>
            ))}
            <form action={addComment} className="mt-3 space-y-2">
              <input type="hidden" name="id" value={doc.id} />
              <textarea name="text" required maxLength={500} placeholder="Write a comment" className="input w-full" />
              <button className="btn-primary">Comment</button>
            </form>
          </section>

          {canEdit(role) && (
            <section className="card">
              <h2 className="heading">Version history</h2>
              {doc.versions.length === 0 && <p className="text-sm text-gray-500">Click &quot;Save version&quot; to keep a copy.</p>}
              {doc.versions.map((v) => (
                <form key={v.id} action={restoreVersion} className="mt-2 flex items-center justify-between text-sm">
                  <input type="hidden" name="id" value={doc.id} />
                  <input type="hidden" name="versionId" value={v.id} />
                  <span>{v.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</span>
                  <button className="cursor-pointer text-indigo-600 hover:underline">Restore</button>
                </form>
              ))}
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
