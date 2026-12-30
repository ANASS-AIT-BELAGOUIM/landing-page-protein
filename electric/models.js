let sceneTime = 0,
  active = [],
  raf = 0,
  renderer;
const models = new Map(),
  T = THREE,
  world = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
camera.position.z = 8;
world.add(new T.HemisphereLight(0xfff9ee, 0xffead8, 2.02));
for (const [x, y, z, i] of [
  [-4, 5, 5, 1.06],
  [4, 3, -3, 2.2],
  [4, 1, 4, 0.42],
]) {
  const l = new T.DirectionalLight(0xffffff, i);
  l.position.set(x, y, z);
  world.add(l);
}
// Orthographic reconstruction. Trace each PNG row rather than mapping a rectangular
// image to a generic cylinder. UVs on the visible half follow the original projection.
function buildModel(id, pic, back) {
  if (models.has(id)) return models.get(id);
  const group = new T.Group(),
    pouch = id === 21 || id === 22,
    pack = id === 23;
  const src = document.createElement("canvas"),
    c = src.getContext("2d", { willReadFrequently: true });
  const w = (src.width = pic.naturalWidth),
    h = (src.height = pic.naturalHeight);
  c.drawImage(pic, 0, 0);
  const pixels = c.getImageData(0, 0, w, h).data;
  const outlines = [],
    mins = [],
    maxs = [];
  for (let y = 0; y < h; y++) {
    let l = 0,
      r = w - 1;
    while (l < w && pixels[(y * w + l) * 4 + 3] < 165) l++;
    while (r > l && pixels[(y * w + r) * 4 + 3] < 165) r--;
    if (r - l > w * 0.08) {
      outlines.push([l, r, y]);
      mins.push(l);
      maxs.push(r);
    }
  }
  const first = outlines[0][2],
    end = outlines.at(-1)[2],
    height = end - first,
    extent = Math.max(...maxs) - Math.min(...mins);
  const m = Math.max(height, extent);
  const atlas = document.createElement("canvas");
  // Retain the original front and expose the secondary photograph as a separate UV island.
  const ref = references[id],
    hasRear = back?.naturalWidth && ref?.region.length === 6;
  const rearWidth = hasRear
    ? Math.min(960, Math.max(440, back.naturalWidth))
    : 0;
  atlas.width = w + 24 + rearWidth;
  atlas.height = h;
  const paint = atlas.getContext("2d");
  paint.fillStyle = pack ? "#d1ccc6" : "#282626";
  paint.fillRect(0, 0, w + 24, h);
  paint.drawImage(src, 0, 0);
  // Derive an unprinted colour for the unseen side from both edges, without fake labels.
  for (const [l, r, y] of outlines) {
    const cols = [0, 1, 2].map((ch) => {
      let a = [];
      for (let k = 0; k < 10; k++)
        for (let edge of [l + 3 + k, r - 3 - k])
          a.push(pixels[(y * w + edge) * 4 + ch]);
      return a.sort((a, b) => a - b)[8];
    });
    paint.fillStyle = "rgb(" + cols.join(",") + ")";
    paint.fillRect(w, y, 24, 1);
  }
  if (hasRear) {
    const [left, top, right, bottom, lo, hi] = ref.region;
    const rearX = w + 24;
    // The cap and shoulders are continuous materials. Use source pixels only on the printed area.
    paint.drawImage(atlas, w + 4, 0, 10, h, rearX, 0, rearWidth, h);
    // Retain the cylindrical cap finish instead of stretching one edge pixel across the lid.
    if (!pouch)
      for (const [l, r, y] of outlines) {
        const v = (y - first) / height;
        if (v < Math.min(lo, 0.135) || v > 0.96) {
          const inset = Math.max(2, (r - l) * 0.055);
          if (r - l > inset * 2)
            paint.drawImage(
              src,
              l + inset,
              y,
              r - l - inset * 2,
              1,
              rearX,
              y,
              rearWidth,
              1,
            );
        }
      }
    const topY = first + height * lo,
      labelH = height * (hi - lo);
    paint.drawImage(
      back,
      left * back.naturalWidth,
      top * back.naturalHeight,
      (right - left) * back.naturalWidth,
      (bottom - top) * back.naturalHeight,
      rearX,
      topY,
      rearWidth,
      labelH,
    );
  }
  const tex = new T.CanvasTexture(atlas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const surface = new T.MeshPhongMaterial({
    map: tex,
    color: 0xffffff,
    specular: 0x252525,
    shininess: 52,
    side: T.DoubleSide,
  });
  const parts = pack
    ? [
        [0.155, 0.234, 0.777, -0.18],
        [0.354, 0.191, 0.811, 0.01],
        [0.847, 0.207, 0.798, -0.1],
        [0.614, 0.15, 0.852, 0.188],
      ]
    : [[0, 0, 0, 0]];
  for (const [cx, ty, by, z0] of parts) {
    const positions = [],
      uv = [],
      faces = [],
      slices = 112,
      rows = 154;
    let maxR = 0;
    for (let j = 0; j <= rows; j++) {
      let v = j / rows,
        idx = Math.round(v * (outlines.length - 1)),
        [a, b, y] = outlines[idx];
      const adjacent = outlines.slice(Math.max(0, idx - 2), idx + 3);
      const median = (k) =>
        adjacent.map((t) => t[k]).sort((a, b) => a - b)[
          Math.floor(adjacent.length / 2)
        ];
      a = median(0);
      b = median(1);
      if (pack) {
        y = (ty + v * (by - ty)) * h;
        let rad =
          (by - ty) *
          h *
          0.26 *
          (v < 0.19
            ? 0.73
            : v < 0.29
              ? 0.73 + 0.27 * Math.sin(((v - 0.19) / 0.1) * 1.57)
              : 1);
        if (v < 0.032) rad *= 0.79 + v * 6.55;
        if (v > 0.957) rad *= 1 - (v - 0.957) * 7;
        a = cx * w - rad;
        b = cx * w + rad;
      }
      const radius = (b - a) / 2 / m,
        mid = (a + b) / 2;
      maxR = Math.max(radius, maxR);
      const Y = pack ? ((0.5 - y / h) * h) / m : ((first + end) / 2 - y) / m;
      for (let k = 0; k <= slices + 2; k++) {
        // Duplicate the two tangent vertices so the back never interpolates across the label.
        const sector = k <= 28 ? k : k <= 85 ? k - 1 : k - 2;
        let angle = (sector / 112 - 0.5) * Math.PI * 2,
          si = Math.sin(angle),
          co = Math.cos(angle);
        const X = pouch ? Math.sign(si) * Math.pow(Math.abs(si), 0.73) : si;
        let Z = pouch
          ? Math.sign(co) *
            Math.pow(Math.abs(co), 0.64) *
            (0.055 + 0.34 * Math.sin(v * Math.PI) ** 0.62) *
            (1 + 0.03 * Math.sin(19 * angle + 8 * v))
          : co;
        if (!pouch && v < 0.092) Z *= 1 + 0.003 * Math.sin(65 * angle);
        const center = (mid - w / 2) / m;
        positions.push(center + radius * X, Y, z0 + radius * Z);
        let xx = mid + X * Math.max(1, (b - a) / 2 - 1.65);
        if (pack) xx = Math.max(1, Math.min(w - 2, xx));
        const reverse = k <= 28 || k >= 86;
        const projected =
          ref?.kind === "Étiquette" && !pouch
            ? Math.asin(Math.max(-1, Math.min(1, -X))) / Math.PI + 0.5
            : (1 - X) * 0.5;
        const backX = hasRear ? w + 26 + projected * (rearWidth - 4) : w + 12;
        uv.push((reverse ? backX : xx) / atlas.width, 1 - y / h);
        if (j && k && k !== 29 && k !== 86) {
          let n = j * (slices + 3) + k;
          faces.push(
            n - slices - 4,
            n - slices - 3,
            n,
            n - slices - 4,
            n,
            n - 1,
          );
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    group.add(new T.Mesh(geo, surface));
    for (const j of [0, rows]) {
      const rim = new T.BufferGeometry(),
        points = [],
        triangles = [];
      const start = j * (slices + 3) * 3;
      for (let k = 0; k < slices + 2; k++) {
        points.push(...positions.slice(start + 3 * k, start + 3 * k + 3));
        if (k > 1) triangles.push(0, k - 1, k);
      }
      rim.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      rim.setIndex(triangles);
      rim.computeVertexNormals();
      group.add(
        new T.Mesh(
          rim,
          new T.MeshPhongMaterial({
            color: pack
              ? 0xd3d1cb
              : [7, 8, 9, 18, 19].includes(id)
                ? 0x224576
                : 0x242225,
            side: T.DoubleSide,
          }),
        ),
      );
    }
  }
  models.set(id, group);
  return group;
}
function clearModels() {
  cancelAnimationFrame(raf);
  active = [];
  sceneTime = 0;
}
function mountModels() {
  clearModels();
  if (!renderer)
    try {
      renderer = new T.WebGLRenderer({
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      });
    } catch {
      return;
    }
  document.querySelectorAll(".photo img,.story img").forEach((pic, i) => {
    const p = products[Number(pic.dataset.id)],
      el = document.createElement("div"),
      canvas = document.createElement("canvas");
    el.className = "model";
    el.tabIndex = 0;
    el.setAttribute("aria-label", p.name + " · Rotation avec les flèches");
    pic.replaceWith(el);
    el.append(pic, canvas);
    if (el.closest(".detail")) {
      const toggle = document.createElement("button");
      toggle.className = "viewMode";
      toggle.textContent = "Photo originale";
      toggle.hidden = true;
      toggle.onclick = () => {
        let original = el.classList.toggle("original");
        toggle.textContent = original ? "Vue 3D" : "Photo originale";
        el.inert = original;
      };
      el.after(toggle);
    }
    const story = el.closest(".story"),
      card = el.closest(".card");
    const m = {
      el,
      pic,
      canvas,
      p,
      story,
      card,
      i,
      yaw: 0,
      pitch: 0,
      speed: 0,
      over: false,
      moved: false,
    };
    const ref = references[p.id];
    m.supportsRear = !!ref?.region.length;
    if (m.supportsRear) {
      m.back = new Image();
      m.back.onerror = () => {
        m.supportsRear = false;
        m.back = null;
      };
      m.back.src = ref.photo;
    }
    if (!m.supportsRear) el.classList.add("frontOnly");
    if (el.closest(".detail") && m.supportsRear) {
      const flip = document.createElement("button");
      flip.className = "flip";
      flip.textContent = "Voir le dos";
      flip.hidden = true;
      m.flip = flip;
      el.parentElement.append(flip);
      flip.onclick = () => {
        el.classList.remove("original");
        el.inert = false;
        el.nextElementSibling.textContent = "Photo originale";
        m.speed = 0;
        m.rest = Infinity;
        m.pitch = 0;
        let target = Math.cos(m.yaw) > 0 ? Math.PI : 0;
        m.goal =
          m.yaw +
          Math.atan2(Math.sin(target - m.yaw), Math.cos(target - m.yaw));
        if (reduced) m.yaw = m.goal;
      };
    }
    active.push(m);
    el.onpointerdown = (e) => {
      if (e.button !== 0) return;
      m.goal = null;
      m.down = true;
      m.moved = false;
      m.x = m.start = e.clientX;
      m.y = e.clientY;
      m.speed = 0;
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) => {
      if (!m.down) return;
      const dx = e.clientX - m.x;
      if (Math.abs(e.clientX - m.start) > 4) m.moved = true;
      m.speed = Math.max(-0.14, Math.min(0.14, dx * 0.009));
      m.yaw += m.speed;
      m.pitch = Math.max(
        -0.15,
        Math.min(0.15, m.pitch + (e.clientY - m.y) * 0.005),
      );
      m.x = e.clientX;
      m.y = e.clientY;
    };
    el.onpointerup = el.onpointercancel = () => {
      m.down = false;
      m.rest = Infinity;
    };
    el.onpointerenter = () => (m.over = true);
    el.onpointerleave = () => (m.over = false);
    el.onclick = (e) => {
      if (m.moved) {
        e.preventDefault();
        m.moved = false;
      }
    };
    el.onkeydown = (e) => {
      if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        m.goal = null;
        m.rest = Infinity;
        m.yaw += e.key === "ArrowLeft" ? -0.4 : 0.4;
      }
    };
    pic.ondragstart = () => false;
  });
  raf = requestAnimationFrame(paint);
}
function paint(now) {
  raf = requestAnimationFrame(paint);
  for (const m of active) {
    const { el, pic, canvas, story, card, i, p } = m,
      r = el.getBoundingClientRect();
    if (
      m.failed ||
      el.classList.contains("original") ||
      r.bottom < 0 ||
      r.top > innerHeight ||
      !pic.naturalWidth ||
      (m.back && !m.back.complete) ||
      !el.clientHeight ||
      (story && getComputedStyle(story).visibility === "hidden")
    )
      continue;
    const w = el.clientWidth,
      h = el.clientHeight;
    if (!m.down && !reduced) {
      m.yaw += m.speed *= 0.82;
      if (now > m.rest) {
        m.yaw -= Math.atan2(Math.sin(m.yaw), Math.cos(m.yaw)) * 0.085;
        m.pitch *= 0.91;
      }
    }
    if (m.goal != null) {
      m.yaw += (m.goal - m.yaw) * 0.17;
      if (Math.abs(m.goal - m.yaw) < 0.002) {
        m.yaw = m.goal;
        m.goal = null;
      }
    }
    if (!m.supportsRear) m.yaw = Math.max(-0.6, Math.min(0.6, m.yaw));
    if (
      m.flip &&
      m.flip.textContent !==
        (Math.cos(m.yaw) > 0 ? "Voir le dos" : "Voir la face")
    )
      m.flip.textContent = Math.cos(m.yaw) > 0 ? "Voir le dos" : "Voir la face";
    const phase = now * 0.0013 + i;
    let angle = m.yaw,
      tilt = m.pitch + 0.006;
    if (!reduced) {
      if (story) angle += Math.max(-0.6, Math.min(0.6, (sceneTime - i) * 1.24));
      if (card) angle += ((r.top + r.height / 2) / innerHeight - 0.5) * 0.19;
      if (!m.rest && (!card || m.over)) angle += Math.sin(phase) * 0.068;
    }
    const key = [Math.round(angle * 160), Math.round(tilt * 180), w, h].join();
    if (key === m.last) continue;
    m.last = key;
    const dim = Math.min(card ? 520 : 780, Math.round(Math.max(w, h) * 1.6));
    if (renderer.domElement.width !== dim) renderer.setSize(dim, dim, false);
    let obj;
    try {
      obj = buildModel(p.id, pic, m.back);
    } catch {
      m.failed = true;
      continue;
    }
    obj.rotation.set(tilt, angle, story ? -0.025 : 0, "YXZ");
    world.add(obj);
    const scale = story ? 0.82 : 0.75;
    obj.scale.setScalar(scale * 2);
    renderer.render(world, camera);
    world.remove(obj);
    if (canvas.width !== dim) canvas.width = canvas.height = dim;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, dim, dim);
    ctx.drawImage(renderer.domElement, 0, 0);
    el.classList.add("ready");
    if (m.flip && m.supportsRear) m.flip.hidden = false;
    if (el.nextElementSibling?.classList.contains("viewMode"))
      el.nextElementSibling.hidden = false;
  }
}
