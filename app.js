const { series, books, posts, media, bio, portrait } = archive;
const $ = (s) => document.querySelector(s);
const main = $("main"),
  viewer = $("dialog"),
  menu = $("#menu");
const num = (n) => String(n).padStart(2, "0");
const esc = (t) =>
  t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const img = (src, title = "", lazy = true) =>
  src
    ? `<img width="${sizes[src]?.[0]}" height="${sizes[src]?.[1]}" src="${src}" alt="${esc(title)}" ${lazy ? 'loading="lazy"' : ""}>`
    : "";
const arrow =
  '<svg viewBox="0 0 26 16" width="26" height="16" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true"><path d="M1 8H24M17 1l7 7-7 7"/></svg>';
const external = (url, label) =>
  `<a class="link" href="${esc(url)}" target="_blank" rel="noopener">${label} ↗</a>`;
const controls = (label) =>
  `<button class="prev circle" aria-label="Previous ${label}" data-step="-1">${arrow}</button><button class="circle" aria-label="Next ${label}" data-step="1">${arrow}</button>`;
const wrap = (i, n = series.length) => (i + n) % n;
let current = 0,
  active,
  slide,
  route;
function galleries() {
  return `<section class="page" id="galleries"><div class="heading"><h2>All <i>galleries</i></h2><small>13 series</small></div><div class="grid">${series.map((s, i) => `<a href="#${s.id}">${img(s.cover)}<div class="row">${s.name}<small>${s.works.length} works</small></div></a>`).join("")}</div></section>`;
}
function home() {
  main.innerHTML = `<section class="home"><h1>Mark <i>McAfee</i> Brown</h1><div class="roles">Artist <b></b> Photographer <b></b> Writer <b></b> Designer</div>
 <div class="stage"></div>
 <div class="bar"><div class="steps">${controls("gallery")}</div><div class="caption" aria-live="polite"></div><a class="view"></a></div>
 <a class="index" href="#galleries"><span></span> All galleries</a></section>${galleries()}`;
  draw();
}
function draw(step = 0) {
  current = wrap(current + step);
  const s = series[current];
  const [width, height] = sizes[s.cover];
  $(".home").style.setProperty("--source-width", width + "px");
  $(".home").style.setProperty("--source-height", height + "px");
  $(".stage").innerHTML = [-1, 0, 1]
    .map((d) => {
      const a = series[wrap(current + d)];
      return d
        ? `<button data-step="${d}" aria-label="Show ${a.name}">${img(a.cover, "", false)}</button>`
        : `<a href="#${s.id}" aria-label="Explore ${s.name}">${img(s.cover, "", false)}</a>`;
    })
    .join("");
  $(".caption").innerHTML = `<a href="#${s.id}">${s.name}</a>`;
  $(".steps").querySelector("span")?.remove();
  $(".steps").insertAdjacentHTML(
    "beforeend",
    `<span>${num(current + 1)} <em>/</em> ${num(series.length)}</span>`,
  );
  $(".view").href = "#" + s.id;
  $(".view").innerHTML = "View gallery " + arrow;
  if (step && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $(".stage").animate(
      [{ opacity: 0.6, transform: "translateX(" + step * 28 + "px)" }, {}],
      { duration: 420, easing: "ease-out" },
    );
  }
}
function workGrid(works) {
  // Balance each row by the combined aspect ratios, keeping the artist's order.
  const rows = [];
  let row = [],
    total = 0;
  function finish() {
    rows.push('<div class="work-row">' + row.join("") + "</div>");
    row = [];
    total = 0;
  }
  works.forEach((work, i) => {
    const [width, height] = sizes[work.file];
    const ratio = Math.max(0.6, width / height);
    if (total && total + ratio > 6.6) finish();
    row.push(
      `<button style="flex:${ratio}" data-work="${i}">${img(work.file)}${esc(work.title)}</button>`,
    );
    total += ratio;
    if (total >= 3.8 || row.length === 5) finish();
  });
  if (row.length) finish();
  return rows.join("");
}
function gallery(s) {
  active = s;
  current = series.indexOf(s);
  const next = series[wrap(current + 1)];
  main.innerHTML = `<section class="page"><a class="back" href="#galleries">← All galleries</a><h1>${s.name}</h1>
 <details><summary>Artist’s notes</summary><div class="prose">${s.notes}</div></details>
 <div class="works">${workGrid(s.works)}</div>
 <div class="heading"><small>Next gallery</small><a href="#${next.id}">${next.name} →</a></div></section>`;
}
function modal(content, kind) {
  const focused = document.activeElement?.dataset.step;
  viewer.className = kind;
  viewer.innerHTML =
    '<button class="close circle" aria-label="Close">×</button>' + content;
  if (!viewer.open) viewer.showModal();
  viewer.scrollTop = 0;
  if (focused) viewer.querySelector(`[data-step="${focused}"]`)?.focus();
}
function showWork(i) {
  slide = wrap(i, active.works.length);
  const w = active.works[slide];
  modal(
    `<div class="piece">${img(w.file, w.title, false)}</div><div class="bar"><div class="steps">${controls("work")}<span>${slide + 1} / ${active.works.length}</span></div><div class="caption">${esc(w.title)}</div><a class="view" href="#contact">Print inquiry ↗</a></div>`,
    "lightbox",
  );
}
function step(d) {
  if (viewer.open && viewer.className === "lightbox") showWork(slide + d);
  else if (!viewer.open && $(".stage")) draw(d);
}
function bookList() {
  main.innerHTML = `<section class="page"><h1>Books</h1><div class="filters"><label>Collection <select><option value="">All books</option>${[...new Set(books.map((b) => b.cat))].map((c) => "<option>" + c + "</option>").join("")}</select></label></div>
 <div class="shelf">${books.map((b, i) => `<button data-book="${i}">${img(b.file)}${esc(b.title)}</button>`).join("")}</div></section>`;
  $("select").onchange = (e) =>
    document
      .querySelectorAll(".shelf button")
      .forEach(
        (el, i) =>
          (el.hidden = !!e.target.value && books[i].cat !== e.target.value),
      );
}
function journal() {
  main.innerHTML = `<section class="page"><div class="heading"><h1>Journal</h1>${external("https://mbrownarts.com/blog/#et_pb_signup_email", "Subscribe")}</div>
 <input type="search" aria-label="Search stories" placeholder="Search stories">
 <div class="stories"></div></section>`;
  function search() {
    const query = $("input").value.trim().toLowerCase();
    $(".stories").innerHTML =
      posts
        .map((p, i) =>
          (p.title + " " + p.date + " " + p.body.replace(/<[^>]*>/g, ""))
            .toLowerCase()
            .includes(query)
            ? `<a href="#story/${i}">${img(p.file)}<div><small>${p.date}</small><h3>${esc(p.title)}</h3></div>${arrow}</a>`
            : "",
        )
        .join("") || "<p>No stories found.</p>";
  }
  $("input").oninput = search;
  search();
}
function story(p) {
  main.innerHTML = `<article class="page"><a class="back" href="#journal">← Journal</a><h1>${esc(p.title)}</h1><small>${p.date}</small><div class="prose">${img(p.file)}${p.body}</div>${external(p.url, "Original post")}</article>`;
}
function about() {
  main.innerHTML = `<section class="page"><div class="split">${img(portrait, "Mark McAfee Brown")}<div><h1>About <i>Mark</i></h1><div class="prose">${bio}</div><a class="link" href="#contact">Contact Mark ↗</a></div></div>
 <div id="media"><h2>In the <i>media</i></h2>${media.map((m) => `<div class="press">${img(m.file)}${external(m.url, m.title)}</div>`).join("")}</div></section>`;
}
function render() {
  viewer.close();
  toggle(false);
  route = location.hash.slice(1) || "home";
  active = null;
  const s = series.find((a) => a.id === route);
  const p = route.startsWith("story/") && posts[route.split("/")[1]];
  if (s) gallery(s);
  else if (p) story(p);
  else if (route === "books") bookList();
  else if (route === "journal") journal();
  else if (["about", "media"].includes(route)) about();
  else if (route === "contact")
    main.innerHTML = `<section class="page split">${img(series[2].cover)}<div><h1>Contact <i>Mark</i></h1><div class="prose"><p>All works are available as archival inkjet prints. For sizes, prices and shipping, include the title of the work and your location in your message.</p></div>${external("https://mbrownarts.com/contact-sales/", "Open Mark’s contact form")}</div></section>`;
  else home();
  const section =
    s || $(".stage")
      ? "galleries"
      : p
        ? "journal"
        : route === "media"
          ? "about"
          : route;
  document
    .querySelectorAll("header a")
    .forEach((a) => a.classList.toggle("active", a.hash === "#" + section));
  document.title =
    (s?.name || p?.title || $("h1").textContent) +
    ($(".stage")
      ? " — Artist, Photographer, Writer & Designer"
      : " — Mark McAfee Brown");
  if (route === "galleries" || route === "media")
    $("#" + route).scrollIntoView();
  else scrollTo(0, 0);
}
function toggle(open) {
  menu.setAttribute("aria-expanded", open);
  menu.textContent = open ? "Close" : "Menu";
  $("nav").classList.toggle("open", open);
}
menu.onclick = () => toggle(!$("nav").classList.contains("open"));
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (e.target.closest("a")) toggle(false);
  if (b?.dataset.step) step(Number(b.dataset.step));
  if (b?.dataset.work) showWork(Number(b.dataset.work));
  if (b?.dataset.book) {
    const a = books[b.dataset.book];
    modal(
      `<div class="split">${img(a.file)}<div><h2>${esc(a.title)}</h2><div class="prose">${a.desc}</div>${external(a.url, "View on MagCloud")}</div></div>`,
      "book",
    );
  }
  if (b?.classList.contains("close") || e.target === viewer) viewer.close();
});
document.addEventListener("keydown", (e) => {
  if (e.target.matches("input,select")) return;
  if (e.key === "Escape") toggle(false);
  if (!viewer.open && $(".stage")?.getBoundingClientRect().bottom < 0) return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight")
    step(e.key === "ArrowRight" ? 1 : -1);
});
let touch;
document.addEventListener(
  "touchstart",
  (e) => (touch = e.target.closest(".stage,.piece") && e.touches[0]),
  { passive: true },
);
document.addEventListener("touchend", (e) => {
  if (!touch) return;
  const d = touch.clientX - e.changedTouches[0].clientX;
  if (
    Math.abs(d) > 45 &&
    Math.abs(d) > Math.abs(touch.clientY - e.changedTouches[0].clientY)
  )
    step(Math.sign(d));
  touch = null;
});
window.onhashchange = render;
render();
