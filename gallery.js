const icons = {
  rooms:
    '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  shrink: '<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10v.5"/>',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  inspect:
    '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  left: '<path d="M3 12h18M11 4l-8 8 8 8"/>',
  right: '<path d="M3 12h18M13 4l8 8-8 8"/>',
};
function icon(name) {
  return `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}
function tool(action, label, symbol, text = "") {
  return `<button data-action="${action}" title="${label}" aria-label="${label}" class="glass">${icon(symbol)}${text}</button>`;
}
function changeRoom(d) {
  location.hash = "room/" + series[wrap(current + d)].id;
}
function tour(i) {
  current = Math.max(i, 0);
  active = series[current];
  document.title = active.name + " — Mark McAfee Brown";
  document.body.classList.add("tour");
  main.innerHTML = `<canvas aria-label="Walk through ${active.name}"></canvas>
<div class="shade"></div><span class="loading" role="status">Loading artwork…</span>
<div class="upper">
<a class="signature" href="#about">Mark <i>McAfee</i> Brown</a>
<div class="tools">${tool("rooms", "Rooms", "rooms", "Rooms")}${document.fullscreenEnabled ? tool("expand", "Toggle fullscreen", document.fullscreenElement ? "shrink" : "expand") : ""}${tool("menu", "Site menu", "menu")}</div></div>
<div class="lower">
<button class="room-heading" data-action="collection" title="Room notes and artwork index">
<span class="kicker">Room ${num(current + 1)} <span>/</span> ${num(series.length)}</span>
<h1>${active.name} ${icon("info")}</h1></button>
<button class="tips" data-action="help" aria-label="How to navigate">
<span><b><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></b> Move</span>
<span>${icon("mouse")} Drag to look</span><span>${icon("inspect")} Click to inspect</span></button>
<div class="tools">${tool("prev", "Previous room", "left")}${tool("next", "Next room", "right")}</div></div>
<button class="touch-help" data-action="help">Drag to look · Tap to walk or inspect</button>`;
  try {
    exhibition.open(current, $("canvas"));
  } catch (error) {
    console.error(error);
    document.body.classList.remove("tour");
    gallery(active);
    $(".back").insertAdjacentHTML(
      "afterend",
      "<p>3D is unavailable in this browser. Browse the works below.</p>",
    );
  }
}
document.addEventListener("fullscreenchange", () => {
  const button = $('[data-action="expand"]');
  if (button)
    button.innerHTML = icon(document.fullscreenElement ? "shrink" : "expand");
});
function panel(content, kind = "") {
  exhibition.stop();
  modal(content, "panel " + kind);
  $(".panel .close").innerHTML = icon("close");
}
function rooms() {
  panel(
    `<span class="kicker">Mark McAfee Brown</span><h2>Gallery rooms</h2>
<div class="room-list">${series.map((s, i) => `<a href="#room/${s.id}" ${i === current ? 'aria-current="page"' : ""}>${img(s.cover)}<span>${num(i + 1)}</span>${s.name}</a>`).join("")}</div>`,
    "wide",
  );
}
function collection() {
  const fromArtwork = viewer.open && viewer.classList.contains("inspection");
  panel(
    `${fromArtwork ? `<button class="back" data-inspect="${slide}">← Back to ${esc(active.works[slide].title)}</button>` : `<span class="kicker">Room ${num(current + 1)}</span>`}
<h2>${active.name}</h2>
<details open><summary>Artist’s notes</summary><div class="prose">${active.notes}</div></details>
<h3>${active.works.length} works</h3><div class="room-list">${active.works.map((w, i) => `<button data-inspect="${i}">${img(w.file)}${esc(w.title)}</button>`).join("")}</div>`,
    "wide",
  );
}
function help() {
  panel(`<span class="kicker">Visitor guide</span><h2>Exploring the gallery</h2>
<p>Drag to look around. Click or tap the floor to walk. Turn around at the bench to explore the rest of the room.</p>
<p>Use W and S to walk, A and D to move sideways, or the arrow keys to walk and turn. Hold Shift to move faster.</p>
<p>Select an artwork or its label to inspect it, or press E for the piece straight ahead. Select the room title for Mark’s notes and a list of all the works.</p>
<p>Use the arrows in the corner or walk to the door at the far end to change rooms.</p>`);
}
function siteMenu() {
  panel(`<span class="kicker">Mark McAfee Brown</span><div class="directory">
<button data-action="help">Visitor guide</button>
<a href="#galleries">Galleries</a><a href="#books">Books</a><a href="#journal">Journal</a><a href="#about">About Mark</a><a href="#contact">Contact</a></div>`);
}
function inspect(i) {
  slide = wrap(i, active.works.length);
  const w = active.works[slide];
  const alt = viewNotes[active.id]?.[w.file] || w.title;
  const context = artworkStories[active.id]?.[w.file];
  panel(
    `<div class="image-area"><img src="${w.file}" alt="${esc(alt)}"></div>
<div class="reading"><div class="description"><span class="kicker">${active.name} · ${num(slide + 1)} / ${active.works.length}</span><h2>${esc(w.title)}</h2>
${context ? `<p>${esc(context)}</p>` : ""}</div>
<div class="read-actions"><div class="tools">${tool("earlier", "Previous work", "left")}${tool("zoom", "Zoom artwork", "inspect")}${tool("later", "Next work", "right")}</div>
<button data-action="locate">View in room</button><button data-action="collection">Artist’s notes</button><a href="#contact">Print inquiry ↗</a></div></div>`,
    "inspection",
  );
  const area = $(".image-area");
  let start;
  area.onpointerdown = (e) => {
    start = {
      x: e.clientX,
      y: e.clientY,
      l: area.scrollLeft,
      t: area.scrollTop,
    };
    area.setPointerCapture(e.pointerId);
  };
  area.onpointermove = (e) => {
    if (start && area.classList.contains("zoom"))
      area.scrollTo(
        start.l + start.x - e.clientX,
        start.t + start.y - e.clientY,
      );
  };
  area.onpointerup = (e) => {
    if (!start) return;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) < 6) zoom(e);
    else if (
      !area.classList.contains("zoom") &&
      Math.abs(dx) > 50 &&
      Math.abs(dx) > Math.abs(dy)
    )
      inspect(slide - Math.sign(dx));
    start = null;
  };
  area.onpointercancel = () => (start = null);
}
function zoom(e) {
  const area = $(".image-area");
  if (area.classList.toggle("zoom")) {
    const r = area.getBoundingClientRect();
    area.scrollTo(
      (e ? e.clientX - r.x : r.width / 2) * 3 - r.width / 2,
      (e ? e.clientY - r.y : r.height / 2) * 3 - r.height / 2,
    );
  } else area.scrollTo(0, 0);
}
const actions = {
  rooms,
  menu: siteMenu,
  collection,
  help,
  zoom: () => zoom(),
  prev: () => changeRoom(-1),
  next: () => changeRoom(1),
  earlier: () => inspect(slide - 1),
  later: () => inspect(slide + 1),
  locate: () => {
    viewer.close();
    exhibition.approach(slide);
  },
  expand: () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen(),
};
document.addEventListener("click", (e) => {
  const button = e.target.closest("button,a");
  if (!button) return;
  if (button.matches(".room-list a")) viewer.close();
  if (button.dataset.action) actions[button.dataset.action]();
  if (button.dataset.inspect != null) inspect(Number(button.dataset.inspect));
});
