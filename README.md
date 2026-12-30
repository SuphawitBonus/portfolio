# Portfolio: Suphawit Thammarat

One-page portfolio. Next.js 16, TypeScript and Tailwind CSS 4. Static, with no analytics and no cookies.

- Content lives in `lib/content.ts`. Every number there comes from the linked project's own repo or README.
- Project screenshots in `public/work/` are captured from the live sites.
- The project area (`components/ControlRoom.tsx`) shows one project at a time; `/#project-id` opens that project. Every
  project needs a clip and a poster. All of them are in the HTML and appear one after another when scripts are off.
  It moves to the next project when a clip ends, once round, until the visitor chooses something.
- The switcher under it (`components/SlideBar.tsx`) can be slid or pressed: on phones the names scroll under the highlight,
  on wide screens the highlight is dragged.
- The betta tank (`components/tank/`) is a three.js scene modelled in code. It loads after the text and shows
  `public/tank-day.png` or `public/tank-night.png` when it cannot run. A new project needs an entry in `cast.ts`.
- The opening (`components/tank/opening.ts`) plays once per visit and can be skipped. It is left out for reduced motion,
  `#section` links, missing WebGL and devices that are not ready within about two seconds.
- CV PDFs in `public/cv/` are built from `D:\CV\suphawit\build.py`.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```
