export type Role = "owner" | "editor" | "viewer" | null;

type DocumentAccess = {
  ownerId: string;
  shares: { userId: string; role: string }[];
};

// what can this user do with this document?
export function getRole(doc: DocumentAccess, userId: string): Role {
  if (doc.ownerId === userId) return "owner";

  const share = doc.shares.find((s) => s.userId === userId);
  if (!share) return null;

  return share.role === "editor" ? "editor" : "viewer";
}

export function canEdit(role: Role) {
  return role === "owner" || role === "editor";
}

// the writer of a comment, or anyone who can edit, may resolve it
export function canResolve(role: Role, isAuthor: boolean) {
  return role !== null && (isAuthor || canEdit(role));
}
