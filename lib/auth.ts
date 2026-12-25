import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

// returns the logged-in user, or sends you to the login page
export async function getUser() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("userId")?.value;
  if (!userId) redirect("/login");

  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) redirect("/login");

  return user;
}
