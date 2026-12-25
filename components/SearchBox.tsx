"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// "query" is the text that was last searched
export default function SearchBox({ query }: { query: string }) {
  const router = useRouter();
  const [text, setText] = useState(query);

  function change(value: string) {
    setText(value);
    // box emptied after a search: show all documents again
    if (value === "" && query) router.replace("/");
  }

  return (
    <form action="/" className="flex gap-2">
      <div className="relative flex-1">
        <input
          name="q"
          value={text}
          onChange={(event) => change(event.target.value)}
          placeholder="Search by title"
          className="input w-full pr-9"
        />
        {text && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => change("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400 hover:text-gray-700"
          >
            ✕
          </button>
        )}
      </div>
      <button className="btn">Search</button>
    </form>
  );
}
