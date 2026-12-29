# Portfolio: Suphawit Thammarat

One-page portfolio. Next.js 16, TypeScript and Tailwind CSS 4. Static, with no analytics and no cookies.

- Content lives in `lib/content.ts`. Every number there comes from the linked project's own repo or README.
- Project screenshots in `public/work/` are captured from the live sites.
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
