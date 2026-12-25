import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

async function login(formData: FormData) {
  "use server";
  const email = String(formData.get("email")).trim().toLowerCase();
  const user = await db.user.findUnique({ where: { email } });
  if (!user) redirect("/login?error=1");

  const cookieStore = await cookies();
  cookieStore.set("userId", user.id, { httpOnly: true });
  redirect("/");
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="card w-full max-w-sm">
        <h1 className="text-2xl font-bold">📝 Doc Editor</h1>
        <p className="mt-1 mb-5 text-sm text-gray-500">Log in to write and share documents.</p>

        <form action={login} className="flex flex-col gap-3">
          <input name="email" type="email" required placeholder="asha@test.com" className="input" />
          <button className="btn-primary">Log in</button>
        </form>

        {error && <p className="mt-3 text-sm text-red-600">No user with that email.</p>}
        <p className="mt-4 text-xs text-gray-400">Test users: asha@test.com, ravi@test.com</p>
      </div>
    </main>
  );
}
