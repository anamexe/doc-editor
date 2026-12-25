"use client";

import { useEffect, useState } from "react";
import { pingPresence } from "@/app/actions";

// shows who else has this document open, checked every 10 seconds
export default function Presence({ id }: { id: string }) {
  const [names, setNames] = useState<string[]>([]);

  useEffect(() => {
    async function check() {
      if (document.hidden) return; // tab not visible, don't count as viewing
      try {
        setNames(await pingPresence(id));
      } catch {
        setNames([]); // connection problem: show nothing
      }
    }

    check();
    const timer = setInterval(check, 10_000);
    return () => clearInterval(timer);
  }, [id]);

  if (names.length === 0) return null;

  return (
    <p className="mb-3 text-sm text-emerald-700 print:hidden">
      🟢 {names.join(", ")} also viewing
    </p>
  );
}
