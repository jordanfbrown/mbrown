// The room is measured in metres. +Z runs down the length of the exhibition.
const exhibition = (() => {
  const T = THREE,
    half = 5.3,
    height = 4.35,
    eye = 1.68,
    gap = 7.2,
    start = 9.6;
  const ring = new T.RingGeometry(0.165, 0.185, 48);
  const plane = new T.PlaneGeometry(),
    cube = new T.BoxGeometry();
  const camera = new T.PerspectiveCamera(55, 1, 0.045, 135),
    mirror = camera.clone();
  let renderer,
    scene,
    floor,
    reflection,
    room,
    project,
    depth,
    paintings,
    obstacles,
    marker,
    travel,
    drag;
  let yaw = 0,
    pitch = 0,
    speed = 0,
    strafe = 0,
    turn = 0,
    frame = 0,
    last = 0,
    dirty = true,
    quality = 1;
  const keys = new Set(),
    position = camera.position,
    ray = new T.Raycaster(),
    pointer = new T.Vector2();
  const invalidate = () => (dirty = true);
  const plasterCache = new Map();
  const load = (url, done = invalidate, error) =>
    new T.TextureLoader().load(url, done, undefined, error);
  const stone = load(surfaces[0]),
    oak = load(surfaces[1]);
  stone.wrapS = stone.wrapT = T.RepeatWrapping;
  oak.colorSpace = T.SRGBColorSpace;
  oak.repeat.y = 0.042;
  oak.anisotropy = 8;
  const light = (map) => new T.MeshBasicMaterial({ map });
  function mesh(parent, geo, mat, x, y, z, w, h, d = 1) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  function group(x, z, angle) {
    const g = new T.Group();
    scene.add(g);
    g.position.set(x, 0, z);
    g.rotation.y = angle;
    return g;
  }
  function texture(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  function glow(ctx, x, y, w, h, stops) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    stops.forEach(([p, c]) => g.addColorStop(p, c));
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function plaster(width, spots, artW, artH, center) {
    const scale = width > 10 ? 110 : 76;
    return texture(
      Math.round(width * scale),
      Math.round(height * scale),
      (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        [
          [0, "#22211e"],
          [0.04, "#474440"],
          [0.37, "#635f59"],
          [0.78, "#57534d"],
          [0.97, "#45433f"],
          [1, "#181716"],
        ].forEach(([a, b]) => g.addColorStop(a, b));
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = "lighter";
        for (let x of spots) {
          glow(c, w / 2 + x * scale, h * 0.48, scale * 3.25, scale * 3.04, [
            [0, "#948979"],
            [0.4, "#63594b"],
            [0.75, "#211d18"],
            [1, "#000"],
          ]);
          glow(c, w / 2 + x * scale, h * 0.32, scale * 1.52, scale * 1.84, [
            [0, "#504738"],
            [0.5, "#221d16"],
            [1, "#000"],
          ]);
        }
        c.globalCompositeOperation = "source-over";
        if (artW) {
          c.fillStyle = "#16130f";
          for (let b of [22, 6]) {
            c.shadowColor = "#120d08ed";
            c.shadowBlur = b;
            c.shadowOffsetY = b * 0.63;
            c.fillRect(
              (w - artW * scale) / 2,
              h - (center + artH / 2) * scale,
              artW * scale,
              artH * scale,
            );
          }
        }
        let im = c.getImageData(0, 0, w, h);
        for (let i = 0; i < im.data.length; i += 4) {
          let a = (Math.random() - 0.5) * 11;
          for (let j = 0; j < 3; j++) im.data[i + j] += a;
        }
        c.putImageData(im, 0, 0);
      },
    );
  }
  // Tint the plaster in each room without coloring the work.
  const finishes = [
    0xffffff, 0xe5f1ff, 0xfff3e9, 0xe6f1e0, 0xf1f5ff, 0xfff8f0, 0xf3edff,
    0xdce5f6, 0xffeedd, 0xffe6df, 0xf2f6ff, 0xf6e8d4, 0xd9ecff,
  ];
  let blocks;
  function block(parent, color, x, y, z, w, h, d) {
    const transform = new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z);
    parent.updateWorldMatrix(true, false);
    transform.premultiply(parent.matrixWorld);
    blocks.push([transform, new T.Color(color)]);
  }
  function batch() {
    const m = new T.InstancedMesh(
      cube,
      new T.MeshBasicMaterial(),
      blocks.length,
    );
    blocks.forEach(([matrix, color], i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, color);
    });
    scene.add(m);
    blocks = null;
  }
  const cylinder = new T.CylinderGeometry(1, 1, 1, 24);
  const lamp = new T.MeshStandardMaterial({ color: 0x262422, roughness: 0.62 });
  const bulb = new T.MeshBasicMaterial({ color: 0xfff6da });
  const flare = texture(128, 128, (c) =>
    glow(c, 64, 64, 64, 64, [
      [0, "#fffde4"],
      [0.18, "#fff1c854"],
      [0.4, "#ffdd9522"],
      [1, "#ffce9000"],
    ]),
  );
  function track(g, width, spots) {
    block(g, 0x100f0e, 0, height - 0.13, 1.45, width, 0.065, 0.075);
    for (let x of spots) {
      block(g, 0x161514, x, height - 0.21, 1.45, 0.065, 0.23, 0.07);
      const m = mesh(
        g,
        cylinder,
        lamp,
        x,
        height - 0.37,
        1.4,
        0.092,
        0.3,
        0.092,
      );
      m.rotation.x = 0.57;
      const b = mesh(
        g,
        cylinder,
        bulb,
        x,
        height - 0.499,
        1.316,
        0.077,
        0.008,
        0.077,
      );
      b.rotation.x = 0.57;
      const halo = new T.Sprite(
        new T.SpriteMaterial({
          map: flare,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      );
      halo.position.set(x, height - 0.516, 1.37);
      halo.scale.setScalar(0.78);
      g.add(halo);
    }
  }
  function wall(x, z, angle, width, index, hero = false) {
    const g = group(x, z, angle),
      work = project.works[index];
    let w = 0,
      h = 0,
      center = hero ? 1.98 : 1.84;
    if (work) {
      let [a, b] = sizes[work.file];
      w = Math.min(hero ? 6.38 : width * 0.748, ((hero ? 2.54 : 2.2) * a) / b);
      h = (w * b) / a;
    }
    const spots = hero ? [-2.45, 0, 2.45] : width > 6 ? [-1.24, 1.24] : [0];
    const key = [width, spots, w.toFixed(2), h.toFixed(2), center].join();
    if (!plasterCache.has(key))
      plasterCache.set(key, light(plaster(width, spots, w, h, center)));
    const mat = plasterCache.get(key);
    mat.color.set(finishes[room]);
    mesh(g, plane, mat, 0, height / 2, 0, width, height);
    block(g, 0x191815, 0, 0.05, 0.015, width, 0.1, 0.03);
    block(g, 0x777169, 0, 0.105, 0.016, width, 0.008, 0.033);
    track(g, width, spots);
    if (!work) return;
    block(g, 0x151311, 0, center, 0.055, w + 0.106, h + 0.106, 0.11);
    block(g, 0x766c5b, 0, center, 0.111, w + 0.026, h + 0.026, 0.008);
    block(g, 0x090807, 0, center, 0.116, w + 0.019, h + 0.019, 0.006);
    const art = mesh(
      g,
      plane,
      new T.MeshBasicMaterial({ color: 0x181715 }),
      0,
      center,
      0.122,
      w,
      h,
    );
    art.userData = { index };
    paintings.push(art);
    const label = texture(416, 244, (c) => {
      c.fillStyle = "#e0dbce";
      c.fillRect(0, 0, 416, 244);
      c.fillStyle = "#23201c";
      c.font = "bold 30px Arial";
      c.fillText(work.title, 22, 55, 370);
      c.font = "22px Arial";
      c.fillText("Mark McAfee Brown", 22, 95);
      c.fillRect(22, 123, 368, 2);
      c.fillText(project.name, 22, 163, 370);
      c.font = "18px Arial";
      c.fillText(
        String(index + 1).padStart(2, "0") + "   /   " + project.works.length,
        22,
        210,
      );
    });
    let lx = w / 2 + 0.36,
      ly = Math.max(1.08, center - h / 2 + 0.08);
    block(g, 0x302a22, lx, ly - 0.012, 0.01, 0.348, 0.205, 0.022);
    const plaque = mesh(g, plane, light(label), lx, ly, 0.024, 0.34, 0.2);
    plaque.userData = { index, label: true };
    paintings.push(plaque);
  }
  function bench() {
    const g = group(0, 4.05, 0);
    obstacles.push([-1.32, 1.32, 3.71, 4.39]);
    for (let x of [-1, 1]) {
      for (let z of [-0.245, 0.245])
        block(g, 0x151413, x, 0.195, z, 0.115, 0.39, 0.055);
      block(g, 0x10100f, x, 0.028, 0, 0.12, 0.056, 0.54);
      block(g, 0x141312, x, 0.37, 0, 0.13, 0.06, 0.65);
    }
    block(g, 0x2c1c10, 0, 0.35, 0, 2.12, 0.09, 0.11);
    for (let i = 0; i < 7; i++) {
      const z = (i - 3) * 0.097;
      block(g, 0x5f351e, 0, 0.426, z, 2.65, 0.088, 0.088);
      const m = mesh(g, plane, light(oak), 0, 0.471, z, 2.65, 0.088);
      m.material.color.set(
        [0xf6e5c0, 0xfff3e0, 0xe1cbb0, 0xffffff, 0xfbf3ed, 0xefe0d1, 0xfff0e0][
          i
        ],
      );
      m.rotation.x = -Math.PI / 2;
      for (let side of [-1, 1]) {
        let face = mesh(
          g,
          plane,
          light(oak),
          0,
          0.425,
          z + side * 0.045,
          2.65,
          0.086,
        );
        face.material.color.set(0xa0908d);
        face.rotation.y = side < 0 ? Math.PI : 0;
      }
    }
  }
  function ground() {
    reflection = new T.WebGLRenderTarget(512, 320, {
      generateMipmaps: true,
      minFilter: T.LinearMipMapLinearFilter,
    });
    const material = new T.ShaderMaterial({
      uniforms: {
        stone: { value: stone },
        reflection: { value: reflection.texture },
        screen: { value: new T.Vector2() },
        end: { value: depth },
      },
      vertexShader: `varying vec3 world;
void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader: `varying vec3 world;
uniform sampler2D stone,reflection;
uniform vec2 screen;
uniform float end;
float box(vec2 p, vec2 b){return length(max(abs(p)-b,0.));}
void main(){
vec2 p=world.xz;
float noise=texture2D(stone,p/5.1).r-.53;
float fine=texture2D(stone,p/1.4).r-.53;
vec2 tile=abs(fract(p/1.76+.5)-.5);
float seams=smoothstep(.497-fwidth(tile.x)*.5,.5,tile.x)+smoothstep(.497-fwidth(tile.y)*.5,.5,tile.y);
float border=min(5.3-abs(p.x),min(p.y,end-p.y));
float wall=1.-.72*exp(-max(border,0.)*4.);
float dist=box(p-vec2(0.,4.05),vec2(1.24,.32));
float leg=box(vec2(abs(p.x)-1.,p.y-4.05),vec2(.06,.28));
float shadow=(1.-.72*exp(-dist*3.7))*(1.-.92*exp(-leg*12.));
if (p.y>9. && p.y<end-3.5) shadow*=1.-.85*exp(-box(vec2(p.x,mod(p.y-9.,7.2)-3.6),vec2(3.15,.12))*4.);
vec2 uv=gl_FragCoord.xy/screen;
uv.y=1.-uv.y;
vec3 reflected=texture2D(reflection,uv+vec2(fine,noise)*.047,2.6).rgb;
float illum=.048+.062*exp(-border*.45)+.071*exp(-length(p*vec2(.38,.66)));
vec3 base=vec3(1.,.899,.779)*illum*(1.+noise*1.55+fine*.86-.23*seams);
gl_FragColor=vec4((base+reflected*(.19+noise*.3))*wall*shadow,1.);
#include <colorspace_fragment>
}`,
    });
    floor = mesh(scene, plane, material, 0, 0, depth / 2, half * 2, depth);
    floor.rotation.x = -Math.PI / 2;
  }
  function build() {
    scene = new T.Scene();
    blocks = [];
    paintings = [];
    obstacles = [];
    scene.background = new T.Color(0x1b1917);
    scene.fog = new T.Fog(scene.background, 11, 22);
    scene.add(new T.HemisphereLight(0xfffaee, 0x716861, 2.4));
    const sun = new T.DirectionalLight(0xfff1db, 3);
    sun.position.set(4, -2, 3);
    scene.add(sun);
    let order = project.works.map((_, i) => i);
    if (room === 0) order = [0, 1, 4, ...order.slice(2).filter((i) => i !== 4)];
    depth = 12.6 + gap * Math.ceil((order.length - 5) / 4);
    wall(0, 0, 0, half * 2, order.shift(), true);
    function sides(z, w) {
      for (let side of [-1, 1])
        wall(side * half, z, (-side * Math.PI) / 2, w, order.shift());
    }
    sides(3.15, 6.3);
    sides(9.45, 6.3);
    for (let z = 12.6; z < depth - 0.1; z += gap) {
      obstacles.push([-3.15, 3.15, z - 0.12, z + 0.12]);
      block(scene, 0x46433d, 0, height / 2, z, 6.299, height, 0.238);
      wall(0, z - 0.12, Math.PI, 6.3, order.shift());
      sides(z + gap / 2, gap);
      wall(0, z + 0.12, 0, 6.3, order.shift());
    }
    const back = group(0, depth, Math.PI);
    wall(0, depth, Math.PI, half * 2, null, true);
    block(back, 0x171611, 0, 1.52, 0.04, 2.5, 3.04, 0.07);
    const sign = texture(900, 1080, (c) => {
      c.fillStyle = "#101011";
      c.fillRect(0, 0, 900, 1080);
      c.fillStyle = "#dfc396";
      c.font = "32px Arial";
      c.textAlign = "center";
      c.fillText("N E X T   R O O M", 450, 408);
      c.fillStyle = "#fffaf4";
      c.font = "78px Display,serif";
      c.fillText(series[wrap(room + 1)].name, 450, 535, 820);
      c.font = "80px Arial";
      c.fillText("→", 450, 670);
    });
    const exit = mesh(back, plane, light(sign), 0, 1.51, 0.081, 2.42, 2.99);
    exit.userData = { index: "next" };
    paintings.push(exit);
    const roof = light(stone);
    roof.color.set(0x373635);
    const ceiling = mesh(scene, plane, roof, 0, height, depth / 2, 10.6, depth);
    ceiling.rotation.x = Math.PI / 2;
    for (let z = 0; z < depth; z += 2.1)
      block(scene, 0x101010, 0, height - 0.012, z, 10.6, 0.026, 0.026);
    for (let x of [-3.85, 3.85])
      block(scene, 0x131210, x, height - 0.064, depth / 2, 0.038, 0.13, depth);
    bench();
    batch();
    ground();
    marker = new T.Mesh(
      ring,
      new T.MeshBasicMaterial({
        color: 0xffffff,
        opacity: 0.78,
        transparent: true,
      }),
    );
    marker.rotation.x = -Math.PI / 2;
    marker.visible = false;
    marker.raycast = () => {};
    scene.add(marker);
    scene.updateMatrixWorld();
    const script = document.createElement("script");
    script.src = "textures/" + project.id + ".js";
    script.onload = () => script.remove();
    script.onerror = () => {
      script.remove();
      if (scene && project.id === script.dataset.id) location.hash = project.id;
    };
    script.dataset.id = project.id;
    document.head.append(script);
  }
  window.galleryTextures = (id, pics) => {
    if (project?.id !== id) return;
    const currentScene = scene;
    let pending = project.works.length;
    function ready() {
      if (scene !== currentScene) return;
      invalidate();
      if (--pending === 0)
        renderer.domElement.setAttribute("aria-busy", "false");
    }
    for (const a of paintings) {
      if (a.userData.index === "next" || a.userData.label) continue;
      const m = a.material;
      m.map = load(
        "data:image/webp;base64," + pics[a.userData.index],
        ready,
        () => {
          if (scene === currentScene) location.hash = id;
        },
      );
      m.map.colorSpace = T.SRGBColorSpace;
      m.map.anisotropy = 4;
      m.color.set(0xffffff);
      m.needsUpdate = true;
    }
  };
  function size() {
    const w = innerWidth,
      h = innerHeight;
    camera.aspect = w / h;
    camera.fov = Math.min(
      85,
      Math.max(49, (2 * Math.atan(0.89 / camera.aspect) * 180) / Math.PI),
    );
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, Math.sqrt(2600000 / (w * h))) * quality,
    );
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(floor.material.uniforms.screen.value);
    reflection.setSize(
      Math.round(512 * Math.min(1, camera.aspect)),
      Math.round(512 / Math.max(1, camera.aspect)),
    );
    invalidate();
  }
  function draw() {
    // Partition walls break the long sight lines. Cull distant wall groups
    // beyond two bays and keep updating only while the camera or assets change.
    for (const child of scene.children)
      if (child.isGroup)
        child.visible = Math.abs(child.position.z - position.z) < 26;

    camera.rotation.set(pitch, yaw, 0, "YXZ");
    camera.updateMatrixWorld();
    mirror.copy(camera);
    mirror.position.y = -position.y;
    mirror.rotation.set(-pitch, yaw, 0, "YXZ");
    floor.visible = false;
    renderer.setRenderTarget(reflection);
    renderer.render(scene, mirror);
    renderer.setRenderTarget(null);
    floor.visible = true;
    renderer.render(scene, camera);
    dirty = false;
  }
  function hit(e) {
    pointer.set(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    );
    ray.setFromCamera(pointer, camera);
    const first = ray
      .intersectObjects(scene.children, true)
      .find((i) => !i.object.isSprite);
    return first?.object === floor ? first.point : first?.object.userData.index;
  }
  const clamp = T.MathUtils.clamp;
  function walk(x, z) {
    hideMarker();
    const r = 0.39;
    position.x = clamp(position.x + x, -half + r, half - r);
    position.z = clamp(position.z + z, r, depth - r);
    for (const [left, right, front, back] of obstacles) {
      let dx = position.x - clamp(position.x, left, right),
        dz = position.z - clamp(position.z, front, back);
      const d = Math.hypot(dx, dz);
      if (d < r && d > 0) {
        position.x += dx * (r / d - 1);
        position.z += dz * (r / d - 1);
      }
    }
    if (position.z > depth - 0.7 && Math.abs(position.x) < 1.2) changeRoom(1);
    invalidate();
  }
  function approach(index) {
    const art = paintings.find((a) => a.userData.index === index);
    if (!art) return;
    const dir = art.getWorldDirection(new T.Vector3()),
      point = art.getWorldPosition(new T.Vector3());
    let dist = Math.min(
      index === 0 ? 3 : 4.5,
      Math.max(
        1.6,
        art.scale.x /
          (1.6 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect),
        art.scale.y / (1.4 * Math.tan((camera.fov * Math.PI) / 360)),
      ),
    );
    position.copy(point.addScaledVector(dir, dist));
    position.y = eye;
    yaw = Math.atan2(dir.x, dir.z);
    pitch = 0;
    stop();
    invalidate();
  }
  function select(target) {
    if (target === "next") changeRoom(1);
    else if (typeof target === "number") {
      stop();
      inspect(target);
    } else if (target?.isVector3) {
      travel = target;
      travel.y = eye;
    }
  }
  function hideMarker() {
    if (marker?.visible) {
      marker.visible = false;
      invalidate();
    }
  }
  function down(e) {
    if (drag) return;
    hideMarker();
    drag = {
      x: e.clientX,
      y: e.clientY,
      yaw,
      pitch,
      id: e.pointerId,
      moved: false,
    };
    renderer.domElement.setPointerCapture(e.pointerId);
    travel = null;
  }
  function move(e) {
    if (!drag) {
      if (e.pointerType === "touch") return;
      const target = hit(e);
      if (target?.isVector3) {
        marker.position.copy(target);
        marker.position.y = 0.008;
        marker.visible = true;
        invalidate();
      } else hideMarker();
      renderer.domElement.style.cursor =
        target?.isVector3 || target === "next"
          ? "pointer"
          : target == null
            ? "grab"
            : "zoom-in";
      return;
    }
    if (drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) < 5 && !drag.moved) return;
    drag.moved = true;
    yaw = drag.yaw + (dx * 2.15) / innerWidth;
    pitch = clamp(drag.pitch + (dy * 1.9) / innerHeight, -1.16, 1.16);
    invalidate();
  }
  function up(e) {
    if (drag?.id !== e.pointerId) return;
    if (!drag.moved) select(hit(e));
    drag = null;
  }
  function stop() {
    hideMarker();
    keys.clear();
    travel = drag = null;
    speed = strafe = turn = 0;
  }
  function key(e) {
    if (viewer.open || e.altKey || e.metaKey || e.ctrlKey) return;
    const k = e.key.toLowerCase();
    if (k === "e" && e.type === "keydown" && !e.repeat)
      select(hit({ clientX: innerWidth / 2, clientY: innerHeight / 2 }));
    if (
      ![
        "w",
        "a",
        "s",
        "d",
        "arrowleft",
        "arrowright",
        "arrowup",
        "arrowdown",
        "shift",
      ].includes(k)
    )
      return;
    e.preventDefault();
    travel = null;
    if (e.type === "keydown") keys.add(k);
    else keys.delete(k);
  }
  const held = (...names) => Number(names.some((k) => keys.has(k)));
  let slow = 0;
  function tick(now) {
    frame = requestAnimationFrame(tick);
    let dt = Math.min(0.065, (now - last) / 1000);
    last = now;
    if (viewer.open) {
      stop();
      return;
    }
    const ease = 1 - Math.exp(-13 * dt);
    const rate = keys.has("shift") ? 5.8 : 3.15;
    speed +=
      ((held("w", "arrowup") - held("s", "arrowdown")) * rate - speed) * ease;
    strafe += ((held("d") - held("a")) * rate - strafe) * ease;
    turn += ((held("arrowleft") - held("arrowright")) * 1.62 - turn) * ease;
    if (travel) {
      const v = travel.clone().sub(position),
        dist = v.length();
      if (dist < 0.05) travel = null;
      else {
        const prev = position.clone();
        v.multiplyScalar(dt * Math.min(5, 4.5 / dist));
        walk(v.x, v.z);
        if (position.distanceTo(prev) < 0.001) travel = null;
      }
    } else if (Math.abs(speed) + Math.abs(strafe) + Math.abs(turn) > 0.003) {
      yaw += turn * dt;
      walk(
        (strafe * Math.cos(yaw) - speed * Math.sin(yaw)) * dt,
        (-speed * Math.cos(yaw) - strafe * Math.sin(yaw)) * dt,
      );
    }
    if (dirty) {
      if (dt > 0.034) slow++;
      else slow = Math.max(0, slow - 1);
      if (slow > 12 && quality > 0.54) {
        quality *= 0.8;
        slow = 0;
        size();
      }
      draw();
    }
  }
  function close() {
    if (!scene) return;
    cancelAnimationFrame(frame);
    stop();
    removeEventListener("resize", size);
    removeEventListener("blur", stop);
    removeEventListener("keydown", key);
    removeEventListener("keyup", key);
    scene.traverse((m) => {
      if (m.isInstancedMesh) m.dispose();
      const map = m.material?.map;
      if (map && ![stone, oak, flare].includes(map)) map.dispose();
      m.material?.dispose();
    });
    plasterCache.clear();
    reflection.dispose();
    scene = project = null;
  }
  function open(i, canvas) {
    if (!renderer)
      renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
    else {
      renderer.domElement.setAttribute("aria-label", canvas.getAttribute("aria-label"));
      canvas.replaceWith(renderer.domElement);
    }
    canvas = renderer.domElement;
    canvas.setAttribute("aria-busy", "true");
    room = i;
    project = series[i];
    yaw = pitch = 0;
    position.set(0, eye, start);
    quality = 1;
    slow = 0;
    build();
    size();
    canvas.onpointerdown = down;
    canvas.onpointermove = move;
    canvas.onpointerup = up;
    canvas.onpointercancel = stop;
    canvas.onpointerleave = hideMarker;
    canvas.onwheel = (e) => {
      travel = null;
      speed = clamp(speed - e.deltaY * 0.014, -5, 5);
    };
    addEventListener("resize", size);
    addEventListener("blur", stop);
    addEventListener("keydown", key);
    addEventListener("keyup", key);
    last = performance.now();
    tick(last);
  }
  return { open, close, approach, stop };
})();
