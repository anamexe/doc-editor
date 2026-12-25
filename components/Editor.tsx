"use client";

import { EditorContent, useEditor, type Content } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState } from "react";
import TurndownService from "turndown";
import { saveDocument, saveVersion } from "@/app/actions";

type Props = {
  id: string;
  title: string;
  content: unknown;
  version: number;
  editable: boolean;
};

export default function Editor({ id, title, content, version, editable }: Props) {
  const [status, setStatus] = useState("Saved");

  // refs keep values between renders without redrawing the screen
  const latest = useRef(""); // newest text not yet saved
  const savedVersion = useRef(version);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saving = useRef<Promise<void>>(Promise.resolve());

  // saves run one after another, never at the same time
  function save() {
    clearTimeout(timer.current);
    saving.current = saving.current.then(async () => {
      const text = latest.current;
      if (!text) return;

      try {
        const result = await saveDocument(id, text, savedVersion.current);
        if (result.ok) {
          savedVersion.current = result.version;
          if (latest.current === text) {
            latest.current = "";
            setStatus("Saved");
          }
        } else if (result.reason === "conflict") {
          setStatus("Not saved: someone else changed this. Copy your text, then reload.");
        } else {
          setStatus("Not saved: you no longer have edit access.");
        }
      } catch {
        setStatus("Not saved: check your connection, then type again.");
      }
    });
    return saving.current;
  }

  const editor = useEditor({
    extensions: [StarterKit],
    content: content as Content,
    editable,
    immediatelyRender: false, // needed with Next.js
    shouldRerenderOnTransaction: true, // keeps toolbar buttons highlighted
    onUpdate: ({ editor }) => {
      latest.current = JSON.stringify(editor.getJSON());
      setStatus("Saving...");
      // wait until typing stops for 1 second
      clearTimeout(timer.current);
      timer.current = setTimeout(save, 1000);
    },
  });

  useEffect(() => {
    // warn before closing the tab with unsaved text
    const warn = (event: BeforeUnloadEvent) => {
      if (latest.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);

    return () => {
      window.removeEventListener("beforeunload", warn);
      if (latest.current) save(); // save when leaving the page
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!editor) return <p>Loading editor...</p>;

  function downloadMarkdown() {
    const turndown = new TurndownService({ headingStyle: "atx" });
    turndown.keep(["u", "s"]); // Markdown has no underline, so keep the tag
    const text = turndown.turndown(editor!.getHTML());

    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
    link.download = `${title}.md`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const chain = () => editor.chain().focus();

  // [label, is it active, what it does]
  const tools: [string, boolean, () => void][] = [
    ["Bold", editor.isActive("bold"), () => chain().toggleBold().run()],
    ["Italic", editor.isActive("italic"), () => chain().toggleItalic().run()],
    ["Underline", editor.isActive("underline"), () => chain().toggleUnderline().run()],
    ["H1", editor.isActive("heading", { level: 1 }), () => chain().toggleHeading({ level: 1 }).run()],
    ["H2", editor.isActive("heading", { level: 2 }), () => chain().toggleHeading({ level: 2 }).run()],
    ["• List", editor.isActive("bulletList"), () => chain().toggleBulletList().run()],
    ["1. List", editor.isActive("orderedList"), () => chain().toggleOrderedList().run()],
    ["Undo", false, () => chain().undo().run()],
    ["Redo", false, () => chain().redo().run()],
  ];

  // colour of the save status
  const statusColor = status.startsWith("Not saved") ? "text-red-600" : "text-gray-500";

  return (
    <div className="min-w-0">
      {/* the toolbar stays at the top while you scroll */}
      <div className="sticky top-0 z-10 mb-3 flex flex-wrap items-center gap-1 rounded-xl border border-gray-200 bg-white p-2 shadow-sm print:hidden">
        {editable &&
          tools.map(([label, active, run]) => (
            <button
              key={label}
              type="button"
              onClick={run}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium ${
                active ? "bg-indigo-600 text-white" : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              {label}
            </button>
          ))}
        <span className={`ml-auto px-2 text-xs ${statusColor}`}>{editable ? status : "View only"}</span>
      </div>

      {/* the white "paper" */}
      <EditorContent
        editor={editor}
        className="rounded-xl border border-gray-200 bg-white px-6 py-8 shadow-sm sm:px-12 print:border-0 print:p-0 print:shadow-none"
      />

      <div className="mt-3 flex flex-wrap gap-2 print:hidden">
        {editable && (
          <button type="button" className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-white transition bg-emerald-700 hover:bg-emerald-800" onClick={async () => { await save(); await saveVersion(id); }}>
            Save version
          </button>
        )}
        <button type="button" className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-white transition bg-sky-700 hover:bg-sky-800" onClick={downloadMarkdown}>Export Markdown</button>
        <button type="button" className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-white transition bg-purple-600 hover:bg-purple-700" onClick={() => window.print()}>Print / PDF</button>
      </div>
    </div>
  );
}
