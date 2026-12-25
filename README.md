# Doc Editor

A small document editor built with Next.js, Tiptap, Prisma and PostgreSQL.

## Features
- Create, rename, delete and search documents
- Rich text: bold, italic, underline, headings, bulleted and numbered lists
- Autosave, with a warning if someone else saved first
- Import `.txt`, `.md` and `.docx` files (up to 900 KB). Images are not imported.
- Share by email as viewer or editor
- Version history (save and restore)
- Comments on a document, which can be resolved
- Shows who else is viewing a document
- Export to Markdown, print or save as PDF

## Setup
1. `npm install`
2. Create `.env` with `DATABASE_URL="your-postgres-url"`
3. `npx prisma db push`
4. `node --env-file=.env prisma/seed.js`
5. `npm run dev`, then open http://localhost:3000/login

Test users: `asha@test.com`, `ravi@test.com`

Run tests with `npm test`.

## Limitations
- Login is mocked (no password) and the cookie is not signed. Do not use it for real data.
- No real-time co-editing or suggestion mode.
- Comments are on the whole document, not on selected text. Refresh to see new ones.
- Version history shows the 10 newest versions.
