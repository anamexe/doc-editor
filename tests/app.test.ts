import { describe, expect, it } from "vitest";
import { fileToContent } from "../lib/importFile";
import { canEdit, canResolve, getRole } from "../lib/permissions";

const doc = {
  ownerId: "owner",
  shares: [
    { userId: "ed", role: "editor" },
    { userId: "vi", role: "viewer" },
  ],
};

describe("permissions", () => {
  it("gives each user the right role", () => {
    expect(getRole(doc, "owner")).toBe("owner");
    expect(getRole(doc, "ed")).toBe("editor");
    expect(getRole(doc, "vi")).toBe("viewer");
    expect(getRole(doc, "stranger")).toBeNull();
  });

  it("lets only owners and editors edit", () => {
    expect(canEdit("owner")).toBe(true);
    expect(canEdit("editor")).toBe(true);
    expect(canEdit("viewer")).toBe(false);
    expect(canEdit(null)).toBe(false);
  });
});

describe("comments", () => {
  it("lets the writer or an editor resolve", () => {
    expect(canResolve("viewer", true)).toBe(true);
    expect(canResolve("viewer", false)).toBe(false);
    expect(canResolve("editor", false)).toBe(true);
    expect(canResolve(null, true)).toBe(false);
  });
});

describe("file import", () => {
  it("keeps Markdown headings and lists", async () => {
    const json = await fileToContent("a.md", Buffer.from("# Title\n\n- one"));
    expect(json.content.map((n: { type: string }) => n.type)).toEqual(
      expect.arrayContaining(["heading", "bulletList"]),
    );
  });

  it("treats HTML in a text file as plain text", async () => {
    const json = await fileToContent("a.txt", Buffer.from("<b>hi</b>"));
    expect(json.content[0].content[0].text).toBe("<b>hi</b>");
  });

  it("rejects other file types", async () => {
    await expect(fileToContent("a.exe", Buffer.from("x"))).rejects.toThrow();
  });
});
