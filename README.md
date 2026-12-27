# Sangramjeet Kumar · Portfolio

Run `npm run dev` with Node.js 18 or later and open [the local preview](http://127.0.0.1:4173). No install step or build is needed.

The 3D scenes play automatically on the regular URL. Rendering stops while the tab is hidden and resumes when it becomes visible.

- `profile.js` contains the project links, descriptions, and skill groups.
- `index.html` contains the introduction, Experience, Resume, and contact links.
- `scenes.js` handles the scroll timeline. The models live in `models.js`, `projects.js` and `badges.js`, with shared geometry in `shapes.js`. The site uses Three.js under the MIT license in `vendor/`.

For a public site, publish `index.html`, `styles.css`, the root `.js` files, `vendor/`, and `assets/` with a static host. Section links are `#skills`, `#projects`, `#experience`, and `#resume`.
