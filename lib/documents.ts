import { db } from "@/lib/db";
import { getRole } from "@/lib/permissions";

// loads a document together with the user's role on it.
// returns null if it doesn't exist or the user has no access.
export async function findDocument(id: string, userId: string) {
  const doc = await db.document.findUnique({
    where: { id },
    include: {
      shares: { include: { user: true } },
      comments: {
        where: { resolved: false },
        include: { user: true },
        orderBy: { createdAt: "asc" },
      },
      versions: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!doc) return null;

  const role = getRole(doc, userId);
  if (!role) return null;

  return { doc, role };
}
