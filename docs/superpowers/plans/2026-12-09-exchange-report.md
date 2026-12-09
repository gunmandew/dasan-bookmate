# Exchange memo shelf and report preview implementation plan

Goal: eliminate blank popup dependence and make book memos a cross-book exchange reading space.
Architecture: render operator report HTML in a sandboxed iframe inside the admin panel, with parent print and HTML download controls. Derive a title-based book shelf from configured club books and shared posts; keep existing IDs/comments. Mark new independent memos with optional scope=library while retaining legacy cohort posts. Default page feed is fully visible and sorted, with optional page filter.
Tech Stack: existing React/TypeScript/Three.js, localStorage/IndexedDB, Playwright/Vitest.

- [ ] Add failing regression tests for popup-free reporting and cross-book visible page feeds.
- [ ] Implement in-panel report preview, printable/downloadable HTML, errors and busy recovery.
- [ ] Add book aggregation, optional memo metadata and independent memo permissions without changing completion criteria.
- [ ] Move cover shelf to book view; provide all/my books, editable book title/ISBN and visible page notes.
- [ ] Run unit/build and targeted browser checks, update changed legacy scenarios, inspect mobile.
- [ ] Review changes, publish using expected GitHub head and verify public report/memo behavior.
