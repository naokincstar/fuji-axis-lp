/* ============================================================
   Fuji Axis — interactive hero: a machined Mt. Fuji.
   The mountain is built like a precision mechanism: stacked
   contour plates (topographic slices) on a datum axis, girdled
   by a slowly-spinning axis ring. Hidden-line (paper & ink)
   rendering keeps it in the site's drawing-sheet language.
   Idle: gentle sway + ring spin. Hover: the contour stack
   opens into an exploded topographic view revealing the axis
   and guide shafts. Drag: rotate. Falls back to the inline SVG
   when WebGL, the CDN, or motion preferences make 3D
   inappropriate.
   ============================================================ */
import * as THREE from "three";

const INK = 0x2a2d38;
const PURPLE = 0x1d1c71;
const PAPER = 0xfdfdfb;

const art = document.querySelector(".hero__art");
if (art) {
  const desktop = window.matchMedia("(min-width: 900px)");
  if (desktop.matches) {
    init();
  } else {
    // init lazily the first time the layout grows past the desktop breakpoint
    let started = false;
    const check = () => {
      if (started || !desktop.matches) return;
      started = true;
      desktop.removeEventListener ? desktop.removeEventListener("change", check) : desktop.removeListener(check);
      window.removeEventListener("resize", check);
      init();
    };
    desktop.addEventListener ? desktop.addEventListener("change", check) : desktop.addListener(check);
    window.addEventListener("resize", check); // fallback where media 'change' never fires
  }
}

function init() {
  if (art.classList.contains("is-3d")) return; // already mounted
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch (e) {
    return; // keep SVG fallback
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "hero3d-canvas";

  /* ---------- materials: paper faces + ink edges = hidden-line drawing ---------- */
  const paperMat = new THREE.MeshBasicMaterial({
    color: PAPER,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const inkLine = (opacity) => new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: opacity });
  const purpleLine = (opacity) => new THREE.LineBasicMaterial({ color: PURPLE, transparent: true, opacity: opacity });

  function discShape(r) {
    const s = new THREE.Shape();
    s.absarc(0, 0, r, 0, Math.PI * 2, false);
    return s;
  }

  /* A solid piece: paper faces + ink edge lines, lying flat (extruded along Y). */
  function piece(shape, height, lineMat, holes, seg) {
    if (holes) shape.holes = holes;
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: seg || 16 });
    geo.rotateX(-Math.PI / 2); // extrude direction -> +Y
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, paperMat));
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), lineMat));
    return g;
  }

  function dashedCircle(radius, y, mat, segments) {
    const pts = [];
    for (let i = 0; i <= (segments || 90); i++) {
      const a = (i / (segments || 90)) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    return line;
  }

  /* ---------- model: machined Mt. Fuji — stacked contour plates ---------- */
  // radius fractions per plate, base -> summit (concave Fuji silhouette)
  const PROFILE = [1.0, 0.74, 0.565, 0.44, 0.35, 0.285, 0.235, 0.195];
  const RB = 92;        // base plate radius
  const THICK = 9;      // plate thickness
  const STEP = 9.9;     // assembled vertical pitch
  const BASE_Y = -40;
  const N = PROFILE.length;
  const CENTER_Y = BASE_Y + ((N - 1) * STEP) / 2;
  const ESTEP = 16;     // exploded vertical pitch

  const parts = [];
  PROFILE.forEach(function (f, i) {
    const r = RB * f;
    const top = i === N - 1;
    const lineMat = top ? purpleLine(0.85) : inkLine(i === 0 ? 0.6 : 0.5);
    const holes = top ? [discShape(r * 0.52)] : null; // crater
    const layer = piece(discShape(r), THICK, lineMat, holes, 64);
    parts.push({
      obj: layer,
      base: BASE_Y + i * STEP,
      exploded: CENTER_Y + (i - (N - 1) / 2) * ESTEP,
      twist: (i % 2 ? 1 : -1) * 0.1, // slight indexed rotation when opened
    });
  });
  parts.forEach(function (p) { p.obj.position.y = p.base; });

  const model = new THREE.Group();
  parts.forEach(function (p) { model.add(p.obj); });

  // guide shafts inside the mechanism (revealed when the mountain opens)
  const rodMat = new THREE.MeshBasicMaterial({ color: PURPLE, transparent: true, opacity: 0.45 });
  for (let k = 0; k < 3; k++) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 58, 10), rodMat);
    const a = (k / 3) * Math.PI * 2 + 0.6;
    rod.position.set(Math.cos(a) * 26, BASE_Y + 20, Math.sin(a) * 26);
    model.add(rod);
  }

  // datum axis: dashed vertical line, graduation ticks, summit node, ground pilot circle
  const axis = new THREE.Group();
  const axisLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, -68, 0),
    new THREE.Vector3(0, 98, 0),
  ]);
  const axisLine = new THREE.Line(
    axisLineGeo,
    new THREE.LineDashedMaterial({ color: PURPLE, transparent: true, opacity: 0.55, dashSize: 6, gapSize: 4.5 })
  );
  axisLine.computeLineDistances();
  axis.add(axisLine);
  [56, 72].forEach(function (y) {
    const tickGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-4, y, 0),
      new THREE.Vector3(4, y, 0),
    ]);
    axis.add(new THREE.Line(tickGeo, inkLine(0.4)));
  });
  const node = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 12), new THREE.MeshBasicMaterial({ color: PURPLE }));
  node.position.y = 94;
  axis.add(node);
  axis.add(dashedCircle(96, BASE_Y, new THREE.LineDashedMaterial({ color: INK, transparent: true, opacity: 0.28, dashSize: 3, gapSize: 5 })));
  model.add(axis);

  // the axis ring: a slowly-spinning tilted gyro girdling the mountain
  const ringTilt = new THREE.Group();
  ringTilt.position.y = -4;
  ringTilt.rotation.z = 0.14;
  const ringSpin = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(72, 0.7, 8, 96).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: PURPLE, transparent: true, opacity: 0.8 })
  );
  ringSpin.add(ring);
  [72, -72].forEach(function (x) {
    const n = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 10), new THREE.MeshBasicMaterial({ color: PURPLE }));
    n.position.set(x, 0, 0);
    ringSpin.add(n);
  });
  ringTilt.add(ringSpin);
  model.add(ringTilt);

  model.rotation.y = 0.5;

  const scene = new THREE.Scene();
  scene.add(model);

  const camera = new THREE.PerspectiveCamera(30, 14 / 13, 10, 1200);
  camera.position.set(150, 148, 246);
  camera.lookAt(0, 2, 0);

  function easeInOut(x) { return x * x * (3 - 2 * x); }
  function applyExplode(v) {
    const e = easeInOut(v);
    parts.forEach(function (p) {
      p.obj.position.y = p.base + (p.exploded - p.base) * e;
      p.obj.rotation.y = p.twist * e;
    });
  }

  /* ---------- mount ---------- */
  art.appendChild(canvas);
  art.classList.add("is-3d");

  function size() {
    const w = art.clientWidth || 450;
    const h = Math.round(w * (13 / 14));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  size();
  renderer.render(scene, camera); // paint the first frame immediately (no blank flash; hidden tabs show content on switch)

  // tiny debug hook (used by tooling; harmless in production)
  window.__fa3d = {
    render: function () { renderer.render(scene, camera); },
    setExplode: function (v) {
      explodeTarget = v; explodeCur = v;
      applyExplode(v);
      renderer.render(scene, camera);
    },
    setView: function (yaw, pitch) {
      model.rotation.y = yaw; model.rotation.x = pitch;
      renderer.render(scene, camera);
    },
  };

  /* ---------- interaction state ---------- */
  let explodeCur = 0, explodeTarget = 0;
  let yawCur = 0, yawTarget = 0, pitchCur = 0, pitchTarget = 0;
  let dragYaw = 0, dragPitch = 0;
  let dragging = false, lastX = 0, lastY = 0, moved = 0;

  const heroEl = document.getElementById("hero") || art;

  heroEl.addEventListener("pointermove", function (e) {
    if (dragging) return;
    const r = heroEl.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    yawTarget = nx * 0.16;
    pitchTarget = ny * 0.1;
  });

  canvas.addEventListener("pointerenter", function () { explodeTarget = 1; });
  canvas.addEventListener("pointerleave", function () { if (!dragging) explodeTarget = 0; });

  canvas.addEventListener("pointerdown", function (e) {
    dragging = true; moved = 0;
    lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    moved += Math.abs(dx) + Math.abs(dy);
    dragYaw += dx * 0.006;
    dragPitch = Math.max(-0.5, Math.min(0.65, dragPitch + dy * 0.005));
    lastX = e.clientX; lastY = e.clientY;
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    canvas.style.cursor = "grab";
    if (e && e.type === "pointerup" && canvas.matches(":hover") === false) explodeTarget = 0;
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  /* ---------- render loop (paused offscreen / hidden tab) ---------- */
  const clock = new THREE.Clock();
  let inView = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
    }, { threshold: 0.02 }).observe(art);
  }

  function frame() {
    requestAnimationFrame(frame);
    if (!inView || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    const k = 1 - Math.pow(0.002, dt); // damping
    explodeCur += (explodeTarget - explodeCur) * k;
    yawCur += (yawTarget - yawCur) * k;
    pitchCur += (pitchTarget - pitchCur) * k;

    const idleYaw = Math.sin(t * 0.22) * 0.1;
    const idleBob = Math.sin(t * 0.7) * 1.4;

    model.rotation.y = 0.5 + idleYaw + yawCur + dragYaw;
    model.rotation.x = 0.02 + pitchCur + dragPitch;
    model.position.y = idleBob * (1 - explodeCur);

    ringSpin.rotation.y = t * 0.35;

    applyExplode(explodeCur);

    renderer.render(scene, camera);
  }

  if (reduceMotion) {
    // static drawing: no idle motion, but drag/hover still re-render
    model.rotation.y = 0.5;
    model.rotation.x = 0.06;
    renderer.render(scene, camera);
    let raf = null;
    const renderOnce = function () {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        explodeCur = explodeTarget;
        applyExplode(explodeCur);
        model.rotation.y = 0.5 + dragYaw;
        model.rotation.x = 0.06 + dragPitch;
        renderer.render(scene, camera);
      });
    };
    ["pointermove", "pointerenter", "pointerleave", "pointerup", "pointerdown"].forEach(function (ev) {
      canvas.addEventListener(ev, renderOnce);
    });
  } else {
    frame();
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(function () { size(); if (reduceMotion) renderer.render(scene, camera); }).observe(art);
  } else {
    window.addEventListener("resize", function () { size(); });
  }
}
