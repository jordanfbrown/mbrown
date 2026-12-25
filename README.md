# Mark McAfee Brown

Open [index.html](index.html) in a browser with WebGL enabled. Keep the folder together when moving it to another computer. The tour runs locally without a server, build step or internet connection. A browser without WebGL opens the photographic index.

## Visiting the gallery

You start facing *Birdland* in NightBlooms. Turn around to explore the aisles behind you. The doorway at the far end leads to the next project.

- Drag to look around. Tap or click the floor to walk there.
- Walk with W and S, sidestep with A and D, or use the arrow keys to walk and turn. Hold Shift to move faster.
- Select an artwork or its label, or press E to inspect the work straight ahead. Click the image to zoom and drag to pan. Swipe an unzoomed image or use the left and right arrows to change works. Escape closes the viewer.
- Select the room title to read Mark’s series notes or open a work directly. From an open artwork, choose **Artist’s notes** to read about the series, then use the back button above the series title to return to the piece. **View in room** places you in front of that work.
- Use **Rooms** or the arrows at lower right to change projects. Each room has its own link, such as [Iceland](index.html#room/iceland).
- The menu includes the original [gallery index](index.html#galleries), books, journal, biography and contact page.

## Maintaining the collection

This gallery based on [mbrownarts.com](https://mbrownarts.com/) includes 13 galleries with 462 artwork entries, 58 unique book titles, 47 journal posts, five press items and the biography. The original import consolidated repeated book listings. Two old image URLs returned page-not-found responses in The Life of a Cowboy and You Nailed It.

- `collection.js` contains the archive and Mark’s writing. Originals in `art/` supply the full-size inspection view. The 3D viewer uses the descriptions in `notes.js` as image alt text. Each entry is keyed by series ID and image filename. The label shows the series, position and title. Add a short entry to `artworkStories` in the same file only when Mark’s own writing supplies a backstory or process detail. Cite the source in a comment. Without an entry the label ends at the title.
- `room.js` builds the scene, renders reflections and handles movement. `gallery.js` and `gallery.css` handle the tour interface. `app.js` and `style.css` handle routing and the archive pages.
- `textures/` holds the surface materials and a WebP preview pack per room. Local file security limits direct use of local image paths in WebGL. The browser loads one room pack at a time. If images or their order change, regenerate the packs from the project root with `node tools/prepare.cjs` using Node.js and Sharp.
- Run `node tools/check.cjs` from the project root with Playwright and Google Chrome installed. It checks navigation, selects each framed work from its viewing position, decodes the original image, checks the artwork labels and alt text and reports animation frame rates during camera turns. Load time and still views are excluded. Frame rate varies with device, display and browser.

The contact and subscription links use the original site. Publisher, press, video and other external links require internet access. The gallery does not sync with WordPress.

Three.js r160 is bundled in `vendor/` with its MIT license. Instrument Serif and DM Sans are bundled with their licenses in `fonts/`. The custom MBDA logo is in `mark.svg`.

Art and original writing © Mark McAfee Brown. Review permissions for third-party images and links before any public launch.
