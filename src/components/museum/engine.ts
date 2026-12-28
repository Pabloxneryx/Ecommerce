import * as THREE from "three";
import { DOOR_HEIGHT, DOOR_WIDTH, frameWidth, PANEL, clamp, doorSpan, doorsOf, tour, wallLength, type Doors, type Stop } from "@/lib/museum/layout";
import { WALLS, frameColors, imageUrl, type Exhibition, type Room, type WallId } from "@/lib/museum/types";
import { GAP, spans, type RoomSpan } from "./plan-geometry";
import { floorTexture, labelTexture, panelTexture, wallTexture } from "./textures";

const EYE = 1.6;
const BODY = 0.45; // distance minimale au mur
const PASS = DOOR_WIDTH / 2 - 0.3;

/** Repère d'un mur : origine en bas à gauche (vu de l'intérieur), axe horizontal, normale vers la salle. */
function wallFrame(s: RoomSpan, wall: WallId) {
  const h = s.w / 2;
  switch (wall) {
    case "N": return { ox: -h, oz: s.zN, dx: 1, dz: 0, nx: 0, nz: 1, rot: 0 };
    case "E": return { ox: h, oz: s.zN, dx: 0, dz: 1, nx: -1, nz: 0, rot: -Math.PI / 2 };
    case "S": return { ox: h, oz: s.zS, dx: -1, dz: 0, nx: 0, nz: -1, rot: Math.PI };
    case "W": return { ox: -h, oz: s.zS, dx: 0, dz: -1, nx: 1, nz: 0, rot: Math.PI / 2 };
  }
}

export type EngineEvents = {
  onRoom: (index: number) => void;
  /** L'utilisateur a choisi une œuvre dans la scène. */
  onPick: (stop: number) => void;
  onMove: (x: number, z: number, yaw: number) => void;
  /** L'utilisateur a repris la main : la visite guidée s'interrompt. */
  onManual: () => void;
  onProgress: (loaded: number, total: number) => void;
};

type Art = { material: THREE.MeshBasicMaterial; image: string; aspect: number; room: number; state: "idle" | "loading" | "ready"; small?: THREE.Texture };

export class MuseumEngine {
  readonly stops: Stop[];
  readonly spans: RoomSpan[];
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(60, 1, 0.05, 160);
  private ray = new THREE.Raycaster();
  private loader = new THREE.TextureLoader();
  private marker: THREE.Mesh;
  private pickables: THREE.Object3D[] = [];
  private arts: Art[] = [];
  private trash: { dispose: () => void }[] = [];
  private abort = new AbortController();
  private observer: ResizeObserver;

  private pos = new THREE.Vector2(0, 0); // x, z
  private yaw = 0;
  private pitch = 0;
  private eye = EYE;
  private eyeAim = EYE;
  private aim: { yaw: number; pitch: number } | null = null;
  private path: { x: number; z: number }[] = [];
  private pathSpeed = 2.4;
  private lookAhead = false;
  private keys = new Set<string>();
  private velocity = new THREE.Vector2();
  private inset = { right: 0, bottom: 0 };
  private insetNow = { right: 0, bottom: 0 };
  private room = -1;
  private focused = -1;
  private dirty = true;
  private raf = 0;
  private last = 0;
  private disposed = false;
  private reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(private host: HTMLElement, private expo: Exhibition, private events: EngineEvents, private font: string) {
    this.stops = tour(expo);
    this.spans = spans(expo.rooms);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.domElement.className = "block h-full w-full touch-none outline-none";
    this.renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(this.renderer.domElement);
    this.camera.rotation.order = "YXZ";

    // Ces lumières ne servent qu'aux cadres et aux bancs : murs et œuvres portent leur propre lumière.
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8078, 2.1));
    const sun = new THREE.DirectionalLight(0xfff4e2, 1.5);
    sun.position.set(2, 8, 3);
    this.scene.add(sun);

    expo.rooms.forEach((room, i) => this.buildRoom(room, i));
    const ring = this.track(new THREE.RingGeometry(0.17, 0.21, 40));
    this.marker = new THREE.Mesh(ring, this.track(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false })));
    this.marker.rotation.x = -Math.PI / 2;
    this.marker.renderOrder = 5;
    this.marker.visible = false;
    this.scene.add(this.marker);

    this.placeAtEntrance(0);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();
    this.bindInput();
    this.raf = requestAnimationFrame(this.tick);
  }

  /* ---------- Construction ---------- */

  private track<T extends { dispose: () => void }>(x: T) { this.trash.push(x); return x; }

  private basic(params: THREE.MeshBasicMaterialParameters) { return this.track(new THREE.MeshBasicMaterial(params)); }

  private buildRoom(room: Room, index: number) {
    const s = this.spans[index];
    const doors = doorsOf(index, this.expo.rooms.length);
    const night = room.lighting === "soir";
    const solid = new THREE.Group(); // tout ce qui se reflète au sol

    for (const wall of WALLS) solid.add(this.buildWall(room, s, wall, doors));

    // Plafond et verrière
    const cz = (s.zS + s.zN) / 2;
    const ceiling = new THREE.Mesh(this.shaded(room.width, room.depth, 0.3), this.basic({ color: night ? 0x34353b : 0xf0f0ec, vertexColors: true }));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, room.height, cz);
    solid.add(ceiling);
    const [gw, gd] = [room.width * 0.55, room.depth * 0.62];
    const glass = new THREE.Mesh(this.track(new THREE.PlaneGeometry(gw, gd)), this.basic({ color: night ? 0x22345a : 0xffffff }));
    glass.rotation.x = Math.PI / 2;
    glass.position.set(0, room.height - 0.01, cz);
    solid.add(glass);
    const bar = this.basic({ color: night ? 0x141519 : 0xc9cbc8 });
    const bars = (n: number, alongX: boolean) => {
      for (let i = 0; i <= n; i++) {
        const m = new THREE.Mesh(this.track(new THREE.BoxGeometry(alongX ? gw + 0.06 : 0.05, 0.07, alongX ? 0.05 : gd + 0.06)), bar);
        m.position.set(alongX ? 0 : -gw / 2 + (gw * i) / n, room.height - 0.045, alongX ? cz - gd / 2 + (gd * i) / n : cz);
        solid.add(m);
      }
    };
    bars(Math.max(2, Math.round(gw / 1.4)), false);
    bars(Math.max(2, Math.round(gd / 1.6)), true);

    // Bancs
    if (room.width >= 7 && room.depth >= 7) {
      const wood = this.track(new THREE.MeshStandardMaterial({ color: night ? 0x6b5138 : 0xa67f55, roughness: 0.6 }));
      const steel = this.track(new THREE.MeshStandardMaterial({ color: 0x2b2c2f, roughness: 0.5 }));
      for (const x of room.width >= 10 ? [-room.width * 0.2, room.width * 0.2] : [room.width * 0.17]) {
        const seat = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.5, 0.09, 1.9)), wood);
        seat.position.set(x, 0.42, cz);
        solid.add(seat);
        for (const z of [-0.7, 0.7]) {
          const leg = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.42, 0.38, 0.05)), steel);
          leg.position.set(x, 0.19, cz + z);
          solid.add(leg);
        }
      }
    }

    room.placements.forEach((p) => {
      const stop = this.stops.findIndex((t) => t.room === index && t.placement === p);
      if (stop >= 0) solid.add(this.buildWork(this.stops[stop], s, stop));
    });

    // Passage vers la salle suivante
    if (doors.north) solid.add(this.buildPassage(room, s));

    this.scene.add(solid);
    // Reflets : la salle est recopiée en miroir sous un sol légèrement translucide.
    const mirror = solid.clone();
    mirror.scale.y = -1;
    this.scene.add(mirror);

    if (room.panelWall && (room.text || room.name)) {
      const f = wallFrame(s, room.panelWall);
      const m = new THREE.Mesh(this.track(new THREE.PlaneGeometry(PANEL.width, PANEL.height)), this.basic({ map: this.track(panelTexture(room, this.font)), transparent: true, depthWrite: false }));
      m.position.set(f.ox + f.dx * room.panelX + f.nx * 0.01, PANEL.y, f.oz + f.dz * room.panelX + f.nz * 0.01);
      m.rotation.y = f.rot;
      m.renderOrder = 3;
      this.scene.add(m);
    }

    const [map, tile] = floorTexture(room.floor);
    this.track(map);
    const depth = room.depth + (doors.north ? GAP : 0);
    map.repeat.set(room.width / tile, depth / tile);
    const floor = new THREE.Mesh(this.shaded(room.width, depth, 0.42), this.basic({ map, vertexColors: true, transparent: true, opacity: room.floor === "parquet" ? 0.9 : 0.84, color: night ? 0xa09da3 : 0xffffff }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, s.zS - depth / 2);
    floor.renderOrder = 1;
    floor.userData.floor = true;
    this.pickables.push(floor);
    this.scene.add(floor);
  }

  /** Plan subdivisé dont les bords sont assombris (occlusion ambiante). */
  private shaded(w: number, d: number, strength: number) {
    const g = this.track(new THREE.PlaneGeometry(w, d, 24, 24));
    const p = g.attributes.position;
    const colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const edge = Math.min(w / 2 - Math.abs(p.getX(i)), d / 2 - Math.abs(p.getY(i)));
      colors.fill(1 - strength * Math.exp(-edge / 0.8), i * 3, i * 3 + 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
  }

  private buildWall(room: Room, s: RoomSpan, wall: WallId, doors: Doors) {
    const len = wallLength(room, wall);
    const door = doorSpan(room, wall, doors);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    if (door) { shape.lineTo(door[0], 0); shape.lineTo(door[0], DOOR_HEIGHT); shape.lineTo(door[1], DOOR_HEIGHT); shape.lineTo(door[1], 0); }
    shape.lineTo(len, 0);
    shape.lineTo(len, room.height);
    shape.lineTo(0, room.height);
    const g = this.track(new THREE.ShapeGeometry(shape));
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / len, uv.getY(i) / room.height);
    const m = new THREE.Mesh(g, this.basic({ map: this.track(wallTexture(room, wall, this.expo.works, doors)) }));
    const f = wallFrame(s, wall);
    m.position.set(f.ox, 0, f.oz);
    m.rotation.y = f.rot;
    m.userData.wall = true;
    this.pickables.push(m);
    return m;
  }

  private buildPassage(room: Room, s: RoomSpan) {
    const g = new THREE.Group();
    const base = new THREE.Color(room.wallColor).multiplyScalar(room.lighting === "soir" ? 0.55 : 0.8);
    const side = this.basic({ color: base });
    const top = this.basic({ color: base.clone().multiplyScalar(0.8) });
    const z = s.zN - GAP / 2;
    for (const k of [-1, 1]) {
      const m = new THREE.Mesh(this.track(new THREE.PlaneGeometry(GAP, DOOR_HEIGHT)), side);
      m.rotation.y = (-k * Math.PI) / 2;
      m.position.set((k * DOOR_WIDTH) / 2, DOOR_HEIGHT / 2, z);
      g.add(m);
    }
    const lintel = new THREE.Mesh(this.track(new THREE.PlaneGeometry(DOOR_WIDTH, GAP)), top);
    lintel.rotation.x = Math.PI / 2;
    lintel.position.set(0, DOOR_HEIGHT, z);
    g.add(lintel);
    return g;
  }

  private buildWork(stop: Stop, s: RoomSpan, index: number) {
    const { placement: p, work } = stop;
    const [w, h] = [work.widthCm / 100, work.heightCm / 100];
    const g = new THREE.Group();
    const f = wallFrame(s, p.wall);
    g.position.set(f.ox + f.dx * p.x, p.y, f.oz + f.dz * p.x);
    g.rotation.y = f.rot;

    const material = this.basic({ color: 0x9a978f });
    const face = new THREE.Mesh(this.track(new THREE.PlaneGeometry(w, h)), material);
    const framed = p.frame !== "aucun";
    face.position.z = framed ? 0.028 : 0.031;
    face.userData.stop = index;
    this.pickables.push(face);
    g.add(face);
    this.arts[index] = { material, image: work.image, aspect: w / h, room: stop.room, state: "idle" };

    const wood = this.track(new THREE.MeshStandardMaterial({ color: frameColors[p.frame], roughness: p.frame === "or" ? 0.35 : 0.65, metalness: p.frame === "or" ? 0.45 : 0 }));
    const box = (bw: number, bh: number, bd: number, x: number, y: number) => {
      const m = new THREE.Mesh(this.track(new THREE.BoxGeometry(bw, bh, bd)), wood);
      m.position.set(x, y, bd / 2);
      m.userData.stop = index;
      this.pickables.push(m);
      g.add(m);
    };
    if (framed) {
      const t = frameWidth(work, p.frame);
      box(w + 2 * t, t, 0.05, 0, h / 2 + t / 2);
      box(w + 2 * t, t, 0.05, 0, -h / 2 - t / 2);
      box(t, h, 0.05, -w / 2 - t / 2, 0);
      box(t, h, 0.05, w / 2 + t / 2, 0);
    } else box(w, h, 0.03, 0, 0);

    const label = new THREE.Mesh(this.track(new THREE.PlaneGeometry(0.2, 0.1125)), this.basic({ map: this.track(labelTexture(work, this.font)), color: 0xf4f4f4 }));
    // Le cartel reste à hauteur de lecture, à droite du cadre.
    label.position.set(w / 2 + frameWidth(work, p.frame) + 0.17, clamp(1.3, p.y - h / 2 + 0.06, p.y + h / 2) - p.y, 0.012);
    label.userData.stop = index;
    this.pickables.push(label);
    g.add(label);
    return g;
  }

  /* ---------- Images ---------- */

  private fit(t: THREE.Texture, aspect: number) {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const img = t.image as HTMLImageElement;
    const r = img.width / img.height / aspect;
    // Recadrage centré si les dimensions saisies ne correspondent pas exactement à la photo.
    if (r > 1) { t.repeat.set(1 / r, 1); t.offset.set((1 - 1 / r) / 2, 0); } else { t.repeat.set(1, r); t.offset.set(0, (1 - r) / 2); }
  }

  /** Charge les images de la salle courante et de ses voisines. */
  private loadAround(room: number) {
    const near = this.arts.filter((a) => Math.abs(a.room - room) <= 1);
    const report = () => this.events.onProgress(near.filter((a) => a.state === "ready").length, near.length);
    report();
    for (const a of near) {
      if (a.state !== "idle") continue;
      a.state = "loading";
      const done = (t?: THREE.Texture) => {
        if (this.disposed) return t?.dispose();
        a.state = "ready";
        if (t) {
          this.fit(t, a.aspect);
          a.small = this.track(t);
          a.material.map ??= t; // la version haute définition a pu arriver avant
          a.material.color.set(0xffffff);
          a.material.needsUpdate = true;
        }
        this.dirty = true;
        report();
      };
      this.loader.load(imageUrl(a.image, "small"), done, undefined, () => done());
    }
  }

  /** Version haute définition, uniquement pour l'œuvre regardée. */
  private sharpen(index: number) {
    const a = this.arts[index];
    this.loader.load(imageUrl(a.image), (t) => {
      if (this.disposed || this.focused !== index) return t.dispose();
      this.fit(t, a.aspect);
      a.material.map = t;
      a.material.color.set(0xffffff);
      a.material.needsUpdate = true;
      this.dirty = true;
    });
  }

  private unfocus() {
    if (this.focused < 0) return;
    const a = this.arts[this.focused];
    this.focused = -1;
    if (a.small && a.material.map !== a.small) {
      a.material.map?.dispose();
      a.material.map = a.small;
    }
  }

  /* ---------- Déplacements ---------- */

  private roomAt(z: number) {
    const i = this.spans.findIndex((s) => z >= s.zN - GAP / 2);
    return i < 0 ? this.spans.length - 1 : i;
  }

  private placeAtEntrance(i: number) {
    const s = this.spans[i];
    if (!s) return;
    this.pos.set(0, s.zS - 1.1);
    this.yaw = 0;
    this.pitch = 0;
    this.dirty = true;
  }

  private route(x: number, z: number) {
    const [a, b] = [this.roomAt(this.pos.y), this.roomAt(z)];
    const points: { x: number; z: number }[] = [];
    const dir = Math.sign(b - a);
    for (let i = a; i !== b; i += dir) {
      const s = this.spans[dir > 0 ? i : i - 1];
      const [near, far] = [s.zN + 0.5, s.zN - GAP - 0.5];
      points.push({ x: 0, z: dir > 0 ? near : far }, { x: 0, z: dir > 0 ? far : near });
    }
    points.push({ x, z });
    return points;
  }

  private walk(x: number, z: number, aim: { yaw: number; pitch: number } | null) {
    const path = this.route(x, z);
    if (this.reduced) {
      this.pos.set(x, z);
      if (aim) { this.yaw = aim.yaw; this.pitch = aim.pitch; }
      this.path = [];
      this.aim = null;
      this.dirty = true;
      return;
    }
    let len = 0;
    let [px, pz] = [this.pos.x, this.pos.y];
    for (const p of path) { len += Math.hypot(p.x - px, p.z - pz); [px, pz] = [p.x, p.z]; }
    this.pathSpeed = clamp(len / 2.6, 1.6, 6);
    this.path = path;
    this.aim = aim;
    this.lookAhead = path.length > 1;
    this.dirty = true;
  }

  /** Espace occupé par le panneau d'information : l'œuvre est recentrée dans la partie visible. */
  setInset(right: number, bottom: number) {
    this.inset = { right, bottom };
    this.dirty = true;
  }

  goToStop(index: number) {
    const stop = this.stops[index];
    if (!stop) return;
    if (this.focused !== index) { this.unfocus(); this.focused = index; this.sharpen(index); }
    const s = this.spans[stop.room];
    const f = wallFrame(s, stop.placement.wall);
    const { widthCm, heightCm } = stop.work;
    const [W, H] = [this.host.clientWidth, this.host.clientHeight];
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const usableH = Math.max(0.25, (H - this.inset.bottom) / H);
    const usableW = Math.max(0.25, (W - this.inset.right) / W);
    const d = Math.max(heightCm / 200 / (tan * usableH), widthCm / 200 / (tan * this.camera.aspect * usableW)) * 1.3;
    const maxD = (stop.placement.wall === "N" || stop.placement.wall === "S" ? s.zS - s.zN : s.w) - BODY;
    const dist = clamp(d, 0.7, maxD);
    // Le regard se met à la hauteur de l'œuvre, pour la voir de face sans déformation.
    this.eyeAim = clamp(stop.placement.y, 1.1, 2.1);
    const [x, z] = [f.ox + f.dx * stop.placement.x, f.oz + f.dz * stop.placement.x];
    const yaw = Math.atan2(f.nx, f.nz);
    this.walk(clamp(x + f.nx * dist, -s.w / 2 + BODY, s.w / 2 - BODY), clamp(z + f.nz * dist, s.zN + BODY, s.zS - BODY), { yaw, pitch: Math.atan2(stop.placement.y - this.eyeAim, dist) });
  }

  /** Redemande une image, par exemple quand le plan vient de s'ouvrir. */
  refresh() { this.dirty = true; }

  goToRoom(index: number) {
    const s = this.spans[index];
    if (!s) return;
    this.release();
    this.walk(0, s.zS - 1.1, { yaw: 0, pitch: 0 });
  }

  /** Quitte l'œuvre regardée, sans bouger. */
  release() {
    this.unfocus();
    this.eyeAim = EYE;
    this.setInset(0, 0);
  }

  private manual() {
    this.path = [];
    this.aim = null;
    this.events.onManual();
  }

  private bindInput() {
    const el = this.renderer.domElement;
    const opt = { signal: this.abort.signal };
    let drag: { id: number; x: number; y: number; moved: number } | null = null;

    el.addEventListener("pointerdown", (e) => {
      if (drag) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
      el.setPointerCapture(e.pointerId);
    }, opt);
    el.addEventListener("pointermove", (e) => {
      if (!drag) return e.pointerType === "mouse" ? this.hover(e) : undefined;
      if (e.pointerId !== drag.id) return;
      const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
      drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (drag.moved < 6) return;
      this.marker.visible = false;
      el.style.cursor = "grabbing";
      if (this.aim || this.path.length) this.manual();
      const k = 1.7 / this.host.clientHeight;
      this.yaw += dx * k;
      this.pitch = clamp(this.pitch + dy * k, -1, 1);
      this.dirty = true;
    }, opt);
    el.addEventListener("pointerup", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const click = drag.moved < 6;
      drag = null;
      el.style.cursor = "grab";
      if (click) this.click(e);
    }, opt);
    el.addEventListener("pointercancel", () => { drag = null; }, opt);
    el.addEventListener("pointerleave", () => { this.marker.visible = false; this.dirty = true; }, opt);

    window.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.closest?.("input, textarea, select, dialog, [data-keys='off']")) return;
      // e.code désigne la touche physique : WASD et ZQSD fonctionnent sans réglage.
      if (!["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) return;
      e.preventDefault();
      if (!this.keys.has(e.code)) { this.keys.add(e.code); this.manual(); }
      this.dirty = true;
    }, opt);
    window.addEventListener("keyup", (e) => this.keys.delete(e.code), opt);
    window.addEventListener("blur", () => this.keys.clear(), opt);
  }

  private cast(e: PointerEvent) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
    return this.ray.intersectObjects(this.pickables, false)[0];
  }

  private hover(e: PointerEvent) {
    const hit = this.cast(e);
    this.renderer.domElement.style.cursor = hit?.object.userData.stop !== undefined || hit?.object.userData.floor ? "pointer" : "grab";
    this.marker.visible = Boolean(hit?.object.userData.floor);
    if (hit) this.marker.position.set(hit.point.x, 0.01, hit.point.z);
    this.dirty = true;
  }

  private click(e: PointerEvent) {
    const hit = this.cast(e);
    if (!hit) return;
    if (hit.object.userData.stop !== undefined) return this.events.onPick(hit.object.userData.stop);
    if (!hit.object.userData.floor) return;
    this.events.onManual();
    const s = this.spans[this.roomAt(hit.point.z)];
    this.walk(clamp(hit.point.x, -s.w / 2 + BODY, s.w / 2 - BODY), clamp(hit.point.z, s.zN + BODY, s.zS - BODY), null);
  }

  /** Avance en glissant le long des murs ; on ne change de salle que par un passage. */
  private step(dx: number, dz: number) {
    const inside = (z: number) => this.spans.find((s) => z <= s.zS - BODY && z >= s.zN + BODY);
    let z = this.pos.y + dz;
    const first = this.spans[0];
    const last = this.spans[this.spans.length - 1];
    z = clamp(z, last.zN + BODY, first.zS - BODY);
    if (!inside(z) && Math.abs(this.pos.x) > PASS) z = this.pos.y;
    const s = inside(z);
    const max = s ? s.w / 2 - BODY : PASS;
    this.pos.set(clamp(this.pos.x + dx, -max, max), z);
  }

  /* ---------- Boucle ---------- */

  private resize() {
    const [w, h] = [this.host.clientWidth || 1, this.host.clientHeight || 1];
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = clamp(60 + (1 - w / h) * 26, 58, 74);
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const ease = 1 - Math.exp(-dt * 6);
    const down = (...c: string[]) => (c.some((k) => this.keys.has(k)) ? 1 : 0);

    // Clavier
    const turn = down("ArrowLeft") - down("ArrowRight");
    if (turn) { this.yaw += turn * dt * 1.6; this.dirty = true; }
    const fwd = down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown");
    const side = down("KeyD") - down("KeyA");
    const norm = Math.max(1, Math.hypot(fwd, side));
    this.velocity.lerp(new THREE.Vector2(side / norm, fwd / norm), 1 - Math.exp(-dt * 9));
    if (this.velocity.length() > 0.01) {
      const v = 2.6 * dt;
      const [sin, cos] = [Math.sin(this.yaw), Math.cos(this.yaw)];
      this.step((this.velocity.x * cos - this.velocity.y * sin) * v, (-this.velocity.x * sin - this.velocity.y * cos) * v);
      this.dirty = true;
    }

    // Marche automatique
    let heading: { yaw: number; pitch: number } | null = null;
    if (this.path.length) {
      let left = this.pathSpeed * dt;
      while (left > 0 && this.path.length) {
        const p = this.path[0];
        const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.y);
        if (this.lookAhead && this.path.length > 1 && d > 0.05) heading = { yaw: Math.atan2(this.pos.x - p.x, this.pos.y - p.z), pitch: 0 };
        if (d <= left) { this.pos.set(p.x, p.z); this.path.shift(); left -= d; } else {
          this.pos.x += ((p.x - this.pos.x) / d) * left;
          this.pos.y += ((p.z - this.pos.y) / d) * left;
          left = 0;
        }
      }
      this.dirty = true;
    }
    const aim = heading ?? this.aim;
    if (aim) {
      const dy = Math.atan2(Math.sin(aim.yaw - this.yaw), Math.cos(aim.yaw - this.yaw));
      const dp = aim.pitch - this.pitch;
      this.yaw += dy * ease * 0.75;
      this.pitch += dp * ease * 0.75;
      if (Math.abs(dy) + Math.abs(dp) > 0.0004) this.dirty = true;
      else if (!this.path.length) this.aim = null;
    }
    for (const k of ["right", "bottom"] as const) {
      const diff = this.inset[k] - this.insetNow[k];
      if (Math.abs(diff) > 0.5) { this.insetNow[k] += diff * (this.reduced ? 1 : ease); this.dirty = true; }
    }

    const lift = this.eyeAim - this.eye;
    if (Math.abs(lift) > 0.001) { this.eye += lift * (this.reduced ? 1 : ease * 0.6); this.dirty = true; }

    const room = this.roomAt(this.pos.y);
    if (room !== this.room && this.spans.length) {
      this.room = room;
      this.events.onRoom(room);
      this.loadAround(room);
    }
    if (!this.dirty) return;
    this.dirty = false;
    this.camera.position.set(this.pos.x, this.eye, this.pos.y);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
    const [w, h] = [this.host.clientWidth || 1, this.host.clientHeight || 1];
    this.camera.setViewOffset(w, h, this.insetNow.right / 2, this.insetNow.bottom / 2, w, h);
    this.renderer.render(this.scene, this.camera);
    this.events.onMove(this.pos.x, this.pos.y, this.yaw);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.abort.abort();
    this.observer.disconnect();
    this.arts.forEach((a) => a.material.map?.dispose());
    this.trash.forEach((x) => x.dispose());
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
