import Link from "next/link";
import { createDocument, deleteDocument, importDocument, logout } from "@/app/actions";
import ConfirmButton from "@/components/ConfirmButton";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import Highlight from "@/components/Highlight";
import SearchBox from "@/components/SearchBox";

const errors: Record<string, string> = {
  nofile: "Choose a file first.",
  toobig: "The file is larger than 900 KB.",
  badfile: "Could not read that file. Use .txt, .md or .docx.",
};

function formatDate(date: Date) {
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; error?: string }>;
}) {
  const user = await getUser();
  const { q = "", error } = await searchParams;

  // search by title, ignoring upper/lower case
  const title = { contains: q, mode: "insensitive" as const };

  const myDocs = await db.document.findMany({
    where: { ownerId: user.id, title },
    orderBy: { updatedAt: "desc" },
  });

  const shared = await db.share.findMany({
    where: { userId: user.id, document: { title } },
    include: { document: { include: { owner: true } } },
    orderBy: { document: { updatedAt: "desc" } },
  });

  return (
    <>
      <header className="border-b border-gray-200 bg-white">
        <form action={logout} className="mx-auto flex max-w-4xl items-center justify-between px-6 py-3">
          <span className="text-lg font-bold">📝 Doc Editor</span>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-gray-500">{user.name}</span>
            <button className="btn">Log out</button>
          </div>
        </form>
      </header>

      <main className="mx-auto max-w-4xl space-y-8 p-6">
        <section className="card flex flex-wrap items-center justify-between gap-4">
          <form action={createDocument}>
            <button className="btn-primary">+ New document</button>
          </form>

          <div>
            <form action={importDocument} className="flex flex-wrap items-center gap-2">
              <input type="file" name="file" accept=".txt,.md,.docx" required className="input max-w-64" />
              <button className="btn">Import</button>
            </form>
            <p className="mt-1 text-xs text-gray-400">.txt, .md or .docx, up to 900 KB</p>
          </div>
          {error && <p className="w-full text-sm text-red-600">{errors[error]}</p>}
        </section>

        <SearchBox key={q} query={q} />

        <section>
          <h2 className="heading">My documents</h2>
          {myDocs.length === 0 && <p className="card text-sm text-gray-500">No documents found.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {myDocs.map((doc) => (
              <div key={doc.id} className="card flex items-start justify-between gap-3 hover:border-indigo-300">
                <Link href={`/docs/${doc.id}`} className="min-w-0 flex-1">
                  <p className="truncate font-semibold">📄 <Highlight text={doc.title} query={q} /></p>
                  <p className="mt-1 text-xs text-gray-400">Edited {formatDate(doc.updatedAt)}</p>
                </Link>
                <form action={deleteDocument}>
                  <input type="hidden" name="id" value={doc.id} />
                  <ConfirmButton message={`Delete "${doc.title}"?`}>Delete</ConfirmButton>
                </form>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="heading">Shared with me</h2>
          {shared.length === 0 && <p className="card text-sm text-gray-500">Nothing shared with you yet.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {shared.map(({ document, role }) => (
              <Link key={document.id} href={`/docs/${document.id}`} className="card block hover:border-indigo-300">
                <p className="truncate font-semibold">👥 <Highlight text={document.title} query={q} /></p>
                <p className="mt-1 text-xs text-gray-400">
                  From {document.owner.name}
                  <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-700">{role}</span>
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
