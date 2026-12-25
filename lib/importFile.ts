import StarterKit from "@tiptap/starter-kit";
import { generateJSON } from "@tiptap/html/server";
import mammoth from "mammoth";
import { marked } from "marked";

export const MAX_FILE_SIZE = 900 * 1024; // 900 KB

// turns an uploaded file into editor content
export async function fileToContent(fileName: string, data: Buffer) {
  const name = fileName.toLowerCase();
  let html: string;

  if (name.endsWith(".docx")) {
    html = (await mammoth.convertToHtml({ buffer: data })).value;
  } else if (name.endsWith(".md")) {
    html = await marked.parse(data.toString("utf8"));
  } else if (name.endsWith(".txt")) {
    // escape < > & so text is never read as HTML, one paragraph per line
    html = data
      .toString("utf8")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .split(/\r?\n/)
      .map((line) => `<p>${line}</p>`)
      .join("");
  } else {
    throw new Error("Unsupported file type");
  }

  // only the formatting the editor knows about is kept
  return generateJSON(html, [StarterKit]);
}
