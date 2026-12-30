import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DOOR_WIDTH, PANEL, baseHeight, clamp, doorsOf, footprint, frameWidth, tour, wallLength, type Stop } from "@/lib/museum/layout";
import { WALLS, frameColors, imageUrl, modelUrl, type Exhibition, type FrameId, type Room, type WallId } from "@/lib/museum/types";
import { buildRoom, frameGeometry, lightScene, onWall, planRoom, styles, wallAxes, wallFinish } from "./architecture";
import { solveLighting, type LightScene, type Lighting } from "./lighting";
import { Materials, floors, type SurfaceName } from "./materials";
import { PhotoRenderer, SAMPLES, TIME_LIMIT, type PhotoRoom } from "./photo";
import { detour, pushOut, type Solid } from "./obstacles";
import { GAP, spans, type RoomSpan } from "./plan-geometry";
import { loadSculpture, type SculptureMesh } from "./sculpture/format";
import { baseSurface, buildStatue } from "./sculpture/statue";
import { labelTexture, panelTexture, shadowTexture } from "./textures";

const EYE = 1.6;
const BODY = 0.45; // distance minimale au mur
const PASS = DOOR_WIDTH / 2 - 0.3;

/** Repère d'un mur dans la scène. */
function wallFrame(s: RoomSpan, wall: WallId) {
  const a = wallAxes({ width: s.w, depth: s.zS - s.zN }, wall);
  return { ...a, oz: a.oz + (s.zS + s.zN) / 2 };
}

type Prop = "canape" | "plante" | "suspension";
const propsOf = (room: Room): Prop[] => {
  const { seat, plants } = styles[room.environment];
  return [...(seat === "canape" ? ["canape" as const] : []), ...(plants ? ["plante" as const] : []), ...(room.environment === "atelier" ? ["suspension" as const] : [])];
};

const GILT: [number, number][] = [[-0.06, 0.018], [0, 0.026], [0.06, 0.03], [0.12, 0.024], [0.2, 0.024], [0.34, 0.03], [0.5, 0.042], [0.62, 0.06], [0.7, 0.066], [0.8, 0.066], [0.86, 0.058], [0.9, 0.058], [0.96, 0.05], [1, 0.04], [1, 0]];
const WOOD: [number, number][] = [[-0.08, 0.02], [0, 0.036], [0.1, 0.04], [0.85, 0.05], [0.96, 0.048], [1, 0.042], [1, 0]];
/** Profils de cadre : [largeur relative, relief en mètres]. */
const profiles: Record<Exclude<FrameId, "aucun">, [number, number][]> = {
  noir: [[-0.08, 0.02], [0, 0.042], [0.06, 0.046], [0.94, 0.046], [1, 0.042], [1, 0]],
  blanc: [[-0.08, 0.02], [0, 0.042], [0.06, 0.046], [0.94, 0.046], [1, 0.042], [1, 0]],
  bois: WOOD,
  noyer: WOOD,
  or: GILT,
  argent: GILT,
  baroque: [[-0.04, 0.02], [0, 0.026], [0.03, 0.034], [0.06, 0.034], [0.09, 0.026], [0.16, 0.026], [0.2, 0.034], [0.24, 0.034], [0.28, 0.03], [0.4, 0.036], [0.52, 0.054], [0.6, 0.078], [0.66, 0.088], [0.74, 0.092], [0.8, 0.086], [0.83, 0.074], [0.87, 0.074], [0.9, 0.08], [0.94, 0.076], [0.98, 0.06], [1, 0.05], [1, 0]],
  // La toile flotte dans une caisse : un joint creux la sépare du bord.
  caisse: [[-0.05, 0.003], [0.55, 0.003], [0.55, 0.046], [1, 0.046], [1, 0]],
  passe: [[0.8, 0.018], [0.8, 0.036], [0.84, 0.04], [0.97, 0.04], [1, 0.036], [1, 0]],
};

export type EngineEvents = {
  onRoom: (index: number) => void;
  /** L'utilisateur a choisi une œuvre dans la scène. */
  onPick: (stop: number) => void;
  onMove: (x: number, z: number, yaw: number) => void;
  /** L'utilisateur a repris la main : la visite guidée s'interrompt. */
  onManual: () => void;
  onProgress: (loaded: number, total: number) => void;
  /** Avancement du rendu photo : null s'il n'est pas disponible, sinon de 0 à 1. */
  onPhoto?: (progress: number | null, on?: boolean) => void;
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
  private overlay = new THREE.Scene();
  private photo: PhotoRenderer | null = null;
  private photoOn = false;
  private preparing = false;
  private photoRooms: PhotoRoom[] = [];
  private still = 0;
  private tracing = false;
  private tracedFor = 0;
  private finished = false;
  private redraw = false;
  private mats: Materials;
  private floors: THREE.Mesh[] = [];
  private solids: Solid[] = [];
  private mirrorCamera = new THREE.PerspectiveCamera();
  private mirrorTarget = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  private touch = window.matchMedia("(pointer: coarse)").matches;
  private pixelRatio = Math.min(window.devicePixelRatio, this.touch ? 1.25 : 1.5);
  private mirrorScale = 0.5;
  private hovered: PointerEvent | null = null;
  private slow = { time: 0, frames: 0 };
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
  /** Tour d'une sculpture : centre, rayon, angle courant et angle restant. */
  private orbit: { x: number; z: number; r: number; angle: number; left: number; pitch: number } | null = null;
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

  constructor(private host: HTMLElement, private expo: Exhibition, private events: EngineEvents, private font: string, start = 0, private keyboard = true) {
    this.stops = tour(expo);
    this.spans = spans(expo.rooms);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.toneMapping = THREE.CustomToneMapping;
    this.renderer.domElement.className = "block h-full w-full touch-none outline-none";
    this.renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(this.renderer.domElement);
    this.camera.rotation.order = this.mirrorCamera.rotation.order = "YXZ";
    this.mats = new Materials(Math.min(8, this.renderer.capabilities.getMaxAnisotropy()));
    this.mats.mirror.map.value = this.mirrorTarget.texture;

    const ring = this.track(new THREE.RingGeometry(0.17, 0.21, 40));
    this.marker = new THREE.Mesh(ring, this.basic({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
    this.marker.rotation.x = -Math.PI / 2;
    this.marker.renderOrder = 5;
    this.marker.visible = false;
    this.overlay.add(this.marker);
    this.placeAtEntrance(start);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();
  }

  /** Charge les matériaux, calcule la lumière et construit les salles. */
  async open() {
    const { rooms, works } = this.expo;
    const names = rooms.flatMap((r): SurfaceName[] => [floors[r.floor].surface, ...WALLS.map((w) => wallFinish(r, w).surface), "platre", "chene", styles[r.environment].ceiling.surface, ...(r.environment === "chapelle" ? ["noyer" as const] : []), ({ cuir: "cuir", canape: "platre", bois: "platre", beton: "beton-mur", pierre: r.environment === "palais" ? "marbre" : "pierre" } as const)[styles[r.environment].seat], ...r.sculptures.flatMap((s) => baseSurface(s) ?? [])]);
    let done = 0;
    const steps = rooms.length + 1;
    this.events.onProgress(0.05, 1);
    const plans = rooms.map((r) => planRoom(r, works));
    // La lumière se calcule pendant que les images se téléchargent.
    const lights = this.solve(rooms.map((r, i) => lightScene(r, works, doorsOf(i, rooms.length), plans[i])));
    const wanted = [...new Set(rooms.flatMap(propsOf))];
    // Une sculpture illisible ne doit pas fermer la salle non plus.
    const meshes = new Map(await Promise.all(this.stops.filter((s) => s.statue && s.work.model).map(async (s) => [s.work.id, await loadSculpture(modelUrl(s.work.model!)).catch(() => null)] as const)));
    const [, , ...models] = await Promise.all([
      this.mats.load(names),
      rooms.some((r) => styles[r.environment].sky) ? this.mats.texture("ciel", true) : null,
      // Un objet de décor manquant ne doit pas fermer la salle.
      ...wanted.map((n) => new GLTFLoader().loadAsync(`/musee/objets/${n}.glb`).then((g) => g.scene).catch(() => null)),
    ]);
    const props = new Map(wanted.map((n, i) => [n, models[i]]));
    this.events.onProgress(++done / steps, 1);
    for (const [i, room] of rooms.entries()) {
      const light = await lights[i];
      if (this.disposed) return;
      await this.buildRoom(room, i, plans[i], light, props, meshes);
      if (this.disposed) return;
      this.events.onProgress(++done / steps, 1);
      await new Promise((ok) => setTimeout(ok));
    }
    if (this.disposed) return;
    this.mats.mirror.on.value = 1;
    this.bindInput();
    this.raf = requestAnimationFrame(this.tick);
    // Proposé partout, mais lancé d'office seulement sur ordinateur : sur téléphone il chauffe et vide la batterie.
    if (PhotoRenderer.supported(this.renderer)) {
      this.photoOn = Boolean(this.events.onPhoto) && !this.touch;
      this.events.onPhoto?.(0, this.photoOn);
    }
  }

  /** Préparé à la première vraie pause du visiteur, sans retarder la visite. */
  private async preparePhoto() {
    this.preparing = true;
    const photo = await PhotoRenderer.create(this.renderer, this.scene, this.photoRooms, this.mats.sky(), () => !this.disposed);
    if (this.disposed) return photo?.dispose();
    this.photo = photo;
    if (!photo) this.stopPhoto();
  }

  /** Active ou coupe le rendu photo à l'arrêt. */
  setPhoto(on: boolean) {
    this.photoOn = on;
    this.dirty = true;
    if (on && !this.photo && !this.preparing) void this.preparePhoto(); // demandé par le visiteur : sans attendre
  }

  private stopPhoto() {
    this.photo?.dispose();
    this.photo = null;
    this.photoOn = this.tracing = false;
    this.dirty = true;
    this.events.onPhoto?.(null);
  }

  /** Calcul dans un fil séparé, ou sur place si le navigateur le refuse. */
  private solve(scenes: LightScene[]): Promise<Lighting>[] {
    try {
      const worker = new Worker(new URL("./lighting.worker.ts", import.meta.url), { type: "module" });
      this.abort.signal.addEventListener("abort", () => worker.terminate());
      let left = scenes.length;
      return scenes.map((scene, id) => new Promise((ok) => {
        const finish = (l: Lighting) => { ok(l); if (--left === 0) worker.terminate(); };
        worker.addEventListener("message", (e: MessageEvent<{ id: number; result: Lighting }>) => { if (e.data.id === id) finish(e.data.result); });
        worker.addEventListener("error", () => finish(solveLighting(scene)), { once: true });
        worker.postMessage({ id, scene });
      }));
    } catch {
      return scenes.map(async (scene) => solveLighting(scene));
    }
  }

  /* ---------- Construction ---------- */

  private track<T extends { dispose: () => void }>(x: T) { this.trash.push(x); return x; }

  private basic(params: THREE.MeshBasicMaterialParameters) { return this.track(new THREE.MeshBasicMaterial(params)); }

  private async buildRoom(room: Room, index: number, plan: ReturnType<typeof planRoom>, light: Lighting, props: Map<Prop, THREE.Object3D | null>, meshes: Map<string, SculptureMesh | null>) {
    const s = this.spans[index];
    const doors = doorsOf(index, this.expo.rooms.length);
    const night = room.lighting === "soir";
    const built = buildRoom({ room, doors, plan, light, mats: this.mats, keep: (x) => this.track(x) });
    const { group, reflective } = built;
    group.position.z = (s.zS + s.zN) / 2;
    let pane: THREE.MeshBasicMaterial | undefined;
    group.traverse((o) => { if (o.userData.pane) pane = (o as THREE.Mesh).material as THREE.MeshBasicMaterial; });
    const c = pane?.color ?? new THREE.Color(0);
    this.photoRooms.push({ z: group.position.z, zN: s.zN, scene: lightScene(room, this.expo.works, doors, plan), light, pane: [c.r, c.g, c.b], sky: Boolean(pane?.map) });
    built.floor.userData.floor = true;
    this.floors.push(built.floor);
    this.pickables.push(built.floor, ...built.walls);
    this.scene.add(group);

    for (const [i, stop] of this.stops.entries()) {
      if (stop.room !== index) continue;
      if (stop.placement) { group.add(this.buildWork(stop, room, i, reflective, built.maps[stop.placement.wall])); continue; }
      const statue = await buildStatue(room, stop.statue, stop.work, meshes.get(stop.work.id) ?? null, { mats: this.mats, font: this.font, keep: (x) => this.track(x), reflective });
      if (this.disposed) { this.trash.forEach((x) => x.dispose()); return; }
      for (const t of statue.targets) { t.userData.stop = i; this.pickables.push(t); }
      group.add(statue.group);
      const f = footprint(stop.work, stop.statue);
      this.solids.push({ x0: f.x0 - 0.35, x1: f.x1 + 0.35, z0: f.z0 + group.position.z - 0.35, z1: f.z1 + group.position.z + 0.35 });
    }
    const reach = 0.28;
    for (const b of [...plan.benches, ...plan.plants.map((p) => ({ ...p, w: 0.4, d: 0.4 }))]) {
      const z = b.z + group.position.z;
      this.solids.push({ x0: b.x - b.w / 2 - reach, x1: b.x + b.w / 2 + reach, z0: z - b.d / 2 - reach, z1: z + b.d / 2 + reach });
    }
    this.placeProps(room, plan, group, props, reflective);

    if (room.panelWall && (room.text || room.name)) {
      const f = wallAxes(room, room.panelWall);
      const m = new THREE.Mesh(this.track(new THREE.PlaneGeometry(PANEL.width, PANEL.height)), this.basic({ map: this.track(panelTexture(room, this.font)), transparent: true, depthWrite: false, toneMapped: false }));
      m.position.set(f.ox + f.dx * room.panelX + f.nx * 0.008, PANEL.y, f.oz + f.dz * room.panelX + f.nz * 0.008);
      m.rotation.y = f.rot;
      m.renderOrder = 3;
      m.userData.photo = "label";
      group.add(m);
    }

    // La salle éclaire ses propres objets : on la photographie à 360° pour les reflets et le relief.
    const target = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
    const probe = new THREE.CubeCamera(0.1, 80, target);
    probe.position.set(0, 1.7, group.position.z);
    for (const m of reflective) if (!m.lightMap) m.visible = false;
    probe.update(this.renderer, this.scene);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const env = this.track(pmrem.fromCubemap(target.texture));
    for (const m of reflective) {
      m.visible = true;
      m.envMap = env.texture;
      // De nuit, bancs et cadres reçoivent aussi le débord des spots, que la capture au centre sous-estime.
      if (night && !m.lightMap) m.envMapIntensity = 1.7;
      m.needsUpdate = true;
    }
    pmrem.dispose();
    target.dispose();
  }

  private placeProps(room: Room, plan: ReturnType<typeof planRoom>, group: THREE.Group, props: Map<Prop, THREE.Object3D | null>, reflective: THREE.MeshStandardMaterial[]) {
    const put = (name: Prop, place: (o: THREE.Object3D, size: THREE.Box3) => void) => {
      const model = props.get(name);
      if (!model || !propsOf(room).includes(name)) return;
      const o = model.clone();
      o.traverse((n) => {
        const mesh = n as THREE.Mesh;
        if (!mesh.isMesh) return;
        const m = this.track((mesh.material as THREE.MeshStandardMaterial).clone());
        if (name === "canape") m.color.setScalar(3.2); // cuir très sombre d'origine
        mesh.material = m;
        reflective.push(m);
      });
      const holder = new THREE.Group();
      holder.add(o);
      place(holder, new THREE.Box3().setFromObject(model));
      group.add(holder);
    };
    for (const b of plan.benches) put("canape", (o) => { o.position.set(b.x, 0, b.z); o.rotation.y = b.x < 0 ? -Math.PI / 2 : Math.PI / 2; });
    for (const [i, plant] of plan.plants.entries()) put("plante", (o, size) => { const k = 1.45 + (i % 3) * 0.12; o.scale.setScalar(k); o.rotation.y = i * 2.1; o.position.set(plant.x, -size.min.y * k, plant.z); });
    for (const b of plan.beams) for (const k of [-1, 1]) put("suspension", (o, size) => o.position.set(k * room.width * 0.36, room.height - b.h - size.max.y, b.at));
  }

  private buildWork(stop: Stop & { statue?: undefined }, room: Room, index: number, reflective: THREE.MeshStandardMaterial[], light: THREE.Texture) {
    const { placement: p, work } = stop;
    const [w, h] = [work.widthCm / 100, work.heightCm / 100];
    const night = room.lighting === "soir";
    const f = wallAxes(room, p.wall);
    const g = new THREE.Group();
    g.position.set(f.ox + f.dx * p.x, p.y, f.oz + f.dz * p.x);
    g.rotation.y = f.rot;
    const pick = (o: THREE.Mesh) => { o.userData.stop = index; this.pickables.push(o); g.add(o); return o; };

    const t = frameWidth(work, p.frame);
    // Ombre portée : la lumière vient d'en haut.
    const margin = 0.3;
    const [fw, fh] = [w + 2 * t, h + 2 * t];
    const shadow = new THREE.Mesh(this.track(new THREE.PlaneGeometry(fw + 2 * margin, fh + 2 * margin)), this.basic({ map: this.track(shadowTexture(fw, fh, margin, night)), transparent: true, depthWrite: false }));
    shadow.position.z = 0.003;
    shadow.renderOrder = 2;
    shadow.userData.photo = "skip"; // le rendu photo calcule la vraie
    g.add(shadow);

    // Les œuvres échappent au traitement des couleurs de la scène : elles restent fidèles à la photographie.
    const material = this.basic({ color: 0x77746d, toneMapped: false });
    const face = pick(new THREE.Mesh(this.track(new THREE.PlaneGeometry(w, h)), material));
    face.userData.photo = "art";
    this.arts[index] = { material, image: work.image, aspect: w / h, room: stop.room, state: "idle" };

    const plain = (color: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.38, ...extra });
    // Les cadres reçoivent la lumière du mur à l'endroit où ils sont accrochés.
    const normal = new THREE.Vector3(f.nx, 0, f.nz);
    const len = wallLength(room, p.wall);
    const own = (m: THREE.MeshStandardMaterial) => { this.track(m); reflective.push(m); return this.mats.lit(m, light, { wall: normal }); };
    const hung = (geo: THREE.BufferGeometry) => this.track(onWall(geo, p.x, p.y, len, room.height));
    if (p.frame === "aucun" || p.frame === "caisse") {
      // Toile montée sur châssis, tranche visible.
      face.position.z = 0.0305;
      pick(new THREE.Mesh(hung(new THREE.BoxGeometry(w, h, 0.03)), own(this.mats.standard("platre", frameColors.aucun)))).position.z = 0.015;
    } else face.position.z = p.frame === "passe" ? 0.017 : 0.021;
    if (p.frame === "passe") {
      pick(new THREE.Mesh(hung(frameGeometry(w, h, [[-0.004, 0.0172], [0.002, 0.02], [0.82 * t, 0.02]])), own(plain(0xf4f1e8, { roughness: 0.95 }))));
    }
    if (p.frame !== "aucun") {
      const finish = {
        noir: () => plain(frameColors.noir), blanc: () => plain(frameColors.blanc), caisse: () => plain(frameColors.caisse), passe: () => plain(frameColors.passe),
        bois: () => this.mats.standard("chene"), noyer: () => this.mats.standard("chene", 0x8a6350),
        or: () => plain(0xd9b266, { metalness: 0.55, roughness: 0.34 }), baroque: () => plain(0xcb9c4b, { metalness: 0.55, roughness: 0.38 }), argent: () => plain(0xcfccc6, { metalness: 0.5, roughness: 0.38 }),
      }[p.frame];
      pick(new THREE.Mesh(hung(frameGeometry(w, h, profiles[p.frame].map(([o, z]) => [o * t, z]))), own(finish())));
    }

    const label = pick(new THREE.Mesh(this.track(new THREE.PlaneGeometry(0.2, 0.1125)), this.basic({ map: this.track(labelTexture(work, this.font)), color: night ? 0xd8d4cc : 0xf2f1ee, toneMapped: false })));
    label.userData.photo = "label";
    // Le cartel reste à hauteur de lecture, à droite du cadre.
    label.position.set(w / 2 + t + 0.17, clamp(1.3, p.y - h / 2 + 0.06, p.y + h / 2) - p.y, 0.006);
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
    // Deux salles : c'est ce qu'on aperçoit par l'enfilade des portes.
    const near = this.arts.filter((a) => Math.abs(a.room - room) <= 2);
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
      };
      this.loader.load(imageUrl(a.image, "small"), done, undefined, () => done());
    }
  }

  /** Version haute définition, uniquement pour l'œuvre regardée. */
  private sharpen(index: number) {
    const a = this.arts[index];
    if (!a) return; // sculpture : pas d'image à charger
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
    if (a?.small && a.material.map !== a.small) {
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
    const direct = this.route(x, z);
    this.orbit = null;
    const path = direct.flatMap((p, i) => detour(this.solids, i ? direct[i - 1] : { x: this.pos.x, z: this.pos.y }, p));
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
    this.lookAhead = direct.length > 1;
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
    if (stop.statue) return this.goToStatue(stop);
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
    // Un meuble ou une sculpture occupe cette place : on se tient juste à côté, le regard toujours sur l'œuvre.
    const want = { x: clamp(x + f.nx * dist, -s.w / 2 + BODY, s.w / 2 - BODY), z: clamp(z + f.nz * dist, s.zN + BODY, s.zS - BODY) };
    const to = pushOut(this.solids, want);
    const free = to.x >= -s.w / 2 + BODY && to.x <= s.w / 2 - BODY && to.z >= s.zN + BODY && to.z <= s.zS - BODY ? to : want;
    this.walk(free.x, free.z, { yaw: free === want || to === want ? yaw : Math.atan2(free.x - x, free.z - z), pitch: Math.atan2(stop.placement.y - this.eyeAim, dist) });
  }

  /** Centre, hauteur du regard et recul pour voir une sculpture entière. */
  private aboutStatue(stop: Stop & { placement?: undefined }) {
    const { statue, work } = stop;
    const s = this.spans[stop.room];
    const [w, h, d] = [work.widthCm / 100, work.heightCm / 100, work.depthCm / 100];
    const base = baseHeight(statue);
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const usableH = Math.max(0.25, (this.host.clientHeight - this.inset.bottom) / Math.max(1, this.host.clientHeight));
    const usableW = Math.max(0.25, (this.host.clientWidth - this.inset.right) / Math.max(1, this.host.clientWidth));
    const across = Math.hypot(w, d);
    // Le haut du socle reste visible : la sculpture n'est pas coupée de son appui.
    const r = Math.max((h / 2 + Math.min(base, 0.18)) / (tan * usableH), across / 2 / (tan * this.camera.aspect * usableW)) * 1.2 + across / 2;
    const mid = base + h / 2;
    this.eyeAim = clamp(mid + 0.1, 1.1, 1.75);
    return { x: statue.x, z: statue.z + (s.zS + s.zN) / 2, s, mid, r: Math.max(r, across / 2 + 0.75), pitch: (dist: number) => Math.atan2(mid - this.eyeAim, dist) };
  }

  private goToStatue(stop: Stop & { placement?: undefined }) {
    const { x, z, s, r, pitch } = this.aboutStatue(stop);
    const front = (stop.statue.turn * Math.PI) / 180;
    const place = (a: number, k: number) => ({ x: clamp(x + Math.sin(a) * r * k, -s.w / 2 + BODY, s.w / 2 - BODY), z: clamp(z + Math.cos(a) * r * k, s.zN + BODY, s.zS - BODY) });
    // De face si possible, sinon par le côté qui laisse le plus de recul.
    let best = place(front, 1);
    let score = -Infinity;
    for (const [off, k] of [[0, 1], [0.35, 1], [-0.35, 1], [0.8, 1], [-0.8, 1], [0, 0.8], [1.4, 1], [-1.4, 1]]) {
      const p = place(front + off, k);
      const free = pushOut(this.solids.filter((b) => !(x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)), p) === p;
      const v = Math.min(1, Math.hypot(p.x - x, p.z - z) / r) - Math.abs(off) * 0.22 - (free ? 0 : 0.6);
      if (v > score) { score = v; best = p; }
    }
    this.walk(best.x, best.z, { yaw: Math.atan2(best.x - x, best.z - z), pitch: pitch(Math.hypot(best.x - x, best.z - z)) });
  }

  /** Fait le tour d'une sculpture, le regard fixé sur elle. */
  circle(index: number) {
    const stop = this.stops[index];
    if (!stop?.statue) return;
    const { x, z, r, pitch } = this.aboutStatue(stop);
    this.path = [];
    this.aim = null;
    this.orbit = { x, z, r, angle: Math.atan2(this.pos.x - x, this.pos.y - z), left: Math.PI * 2, pitch: pitch(r) };
    this.dirty = true;
  }

  private stepOrbit(dt: number) {
    const o = this.orbit!;
    const s = this.spans[this.roomAt(o.z)];
    // Départ et arrivée en douceur.
    const speed = 0.55 * Math.min(1, 0.15 + (Math.PI * 2 - o.left) * 2, 0.08 + o.left * 1.6);
    const da = Math.min(o.left, speed * dt);
    o.angle += da;
    o.left -= da;
    const x = clamp(o.x + Math.sin(o.angle) * o.r, -s.w / 2 + BODY, s.w / 2 - BODY);
    const z = clamp(o.z + Math.cos(o.angle) * o.r, s.zN + BODY, s.zS - BODY);
    const to = pushOut(this.solids.filter((b) => !(o.x > b.x0 && o.x < b.x1 && o.z > b.z0 && o.z < b.z1)), { x, z });
    const k = 1 - Math.exp(-dt * 5);
    this.pos.x += (to.x - this.pos.x) * k;
    this.pos.y += (to.z - this.pos.y) * k;
    const yaw = Math.atan2(this.pos.x - o.x, this.pos.y - o.z);
    this.yaw += Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)) * Math.min(1, k * 2.5);
    this.pitch += (o.pitch - this.pitch) * k;
    this.dirty = true;
    if (o.left <= 0) this.orbit = null;
  }

  /** Redemande une image, par exemple quand le plan vient de s'ouvrir. */
  refresh() { this.dirty = true; }

  /** Position du regard, pour retrouver le même point de vue dans une salle reconstruite. */
  get view() { return { x: this.pos.x, z: this.pos.y, yaw: this.yaw, pitch: this.pitch }; }
  set view(v: { x: number; z: number; yaw: number; pitch: number }) {
    const s = this.spans[0];
    this.pos.set(clamp(v.x, -s.w / 2 + BODY, s.w / 2 - BODY), clamp(v.z, s.zN + BODY, s.zS - BODY));
    [this.yaw, this.pitch] = [v.yaw, v.pitch];
    this.dirty = true;
  }

  /** Se place face à un mur, avec assez de recul pour le voir largement. */
  face(wall: WallId, instant = false) {
    const s = this.spans[0];
    const f = wallFrame(s, wall);
    const [cz, away] = [(s.zN + s.zS) / 2, wall === "N" || wall === "S" ? (s.zS - s.zN) / 2 : s.w / 2];
    const back = Math.max(0, away - 1.2);
    const [x, z, yaw] = [f.nx * back, cz + f.nz * back, Math.atan2(f.nx, f.nz)];
    if (instant) this.view = { x, z, yaw, pitch: 0 };
    else this.walk(x, z, { yaw, pitch: 0 });
  }

  goToRoom(index: number) {
    const s = this.spans[index];
    if (!s) return;
    this.release();
    this.walk(0, s.zS - 1.1, { yaw: 0, pitch: 0 });
  }

  /** Quitte l'œuvre regardée, sans bouger. */
  release() {
    this.unfocus();
    this.orbit = null;
    this.eyeAim = EYE;
    this.setInset(0, 0);
  }

  private manual() {
    this.orbit = null;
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
      if (!drag) return e.pointerType === "mouse" ? void (this.hovered = e) : undefined;
      if (e.pointerId !== drag.id) return;
      const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
      drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (drag.moved < 6) return;
      this.marker.visible = false;
      el.style.cursor = "grabbing";
      this.hovered = null;
      if (this.aim || this.path.length || this.orbit) this.manual();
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
    el.addEventListener("pointerleave", () => { this.hovered = null; this.marker.visible = false; this.redraw = true; }, opt);

    if (!this.keyboard) return;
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
    this.redraw = true;
  }

  private click(e: PointerEvent) {
    const hit = this.cast(e);
    if (!hit) return;
    if (hit.object.userData.stop !== undefined) return this.events.onPick(hit.object.userData.stop);
    if (!hit.object.userData.floor) return;
    this.events.onManual();
    const s = this.spans[this.roomAt(hit.point.z)];
    const to = pushOut(this.solids, { x: clamp(hit.point.x, -s.w / 2 + BODY, s.w / 2 - BODY), z: clamp(hit.point.z, s.zN + BODY, s.zS - BODY) });
    this.walk(to.x, to.z, null);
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
    const to = pushOut(this.solids, { x: clamp(this.pos.x + dx, -max, max), z });
    this.pos.set(to.x, to.z);
  }

  /* ---------- Boucle ---------- */

  private resize() {
    const [w, h] = [this.host.clientWidth || 1, this.host.clientHeight || 1];
    this.renderer.setSize(w, h, false);
    const k = Math.min(1, this.pixelRatio * this.mirrorScale);
    this.mirrorTarget.setSize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)));
    this.camera.aspect = w / h;
    this.camera.fov = clamp(60 + (1 - w / h) * 26, 58, 74);
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const before = this.last;
    const dt = Math.min(0.05, (now - before) / 1000);
    this.last = now;
    if (this.hovered) { this.hover(this.hovered); this.hovered = null; } // une seule recherche par image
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
    if (this.orbit) this.stepOrbit(dt);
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
    if (!this.dirty) return this.rest(now, now - before);
    const moving = this.still === 0; // deux images d'affilée en mouvement : la durée mesurée est bien celle du rendu
    this.dirty = this.redraw = false;
    this.still = 0;
    if (this.tracing) { this.tracing = false; this.events.onPhoto?.(0); }
    this.camera.position.set(this.pos.x, this.eye, this.pos.y);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
    const [w, h] = [this.host.clientWidth || 1, this.host.clientHeight || 1];
    this.camera.setViewOffset(w, h, this.insetNow.right / 2, this.insetNow.bottom / 2, w, h);
    if (this.mats.mirror.on.value) this.renderMirror(w, h);
    this.draw(0);
    if (moving) this.adapt(now - before);
    this.events.onMove(this.pos.x, this.pos.y, this.yaw);
  };

  /** Image affichée : la vue temps réel, recouverte peu à peu par le rendu photo, puis le repère au sol. */
  private draw(photo: number) {
    if (photo < 1) this.renderer.render(this.scene, this.camera);
    if (photo > 0) this.photo!.show(photo);
    this.renderer.autoClear = false;
    if (this.marker.visible) this.renderer.render(this.overlay, this.camera);
    this.renderer.autoClear = true;
  }

  /** Le regard est posé : on calcule la même vue par lancer de chemins. */
  private rest(now: number, ms: number) {
    this.still += ms;
    const p = this.photo;
    const loading = this.arts.some((a) => Math.abs(a.room - this.room) <= 2 && a.state === "loading");
    if (this.photoOn && !p && !this.preparing && !loading && this.still > 1200) void this.preparePhoto();
    if (p && this.photoOn && !this.tracing && !loading && this.still > 350) {
      p.start(this.camera, this.arts[this.focused]?.material ?? null);
      this.tracing = true;
      this.tracedFor = 0;
      this.finished = false;
    } else if (p && this.tracing && !this.finished) {
      const hd = new URLSearchParams(location.search).has("hd");
      this.tracedFor += Math.min(ms, 2000);
      const pass = p.step(now);
      this.finished = p.samples >= SAMPLES || (!hd && this.tracedFor > TIME_LIMIT);
      // Carte graphique trop lente pour une image propre : on revient au rendu temps réel seul, sauf « ?hd ».
      if (this.finished && p.samples < 4 && !document.hidden) return this.stopPhoto();
      // L'image évolue de moins en moins : inutile de la débruiter à chaque passe.
      if (this.finished || (pass && ([2, 3, 4, 6, 9, 12, 20].includes(p.samples) || p.samples % 32 === 0))) this.redraw = true;
      if (pass || this.finished) this.events.onPhoto?.(this.finished ? 1 : Math.max(p.samples / SAMPLES, hd ? 0 : this.tracedFor / TIME_LIMIT));
    }
    if (!this.redraw) return;
    this.redraw = false;
    const k = this.tracing && p ? clamp((p.samples - 1) / 5, 0, 1) : 0;
    this.draw(k * k * (3 - 2 * k));
  }

  /** Image de la salle vue depuis dessous le sol, relue par le matériau du sol selon son poli. */
  private renderMirror(w: number, h: number) {
    const m = this.mirrorCamera;
    m.fov = this.camera.fov;
    m.aspect = this.camera.aspect;
    m.near = this.camera.near;
    m.far = this.camera.far;
    m.position.set(this.pos.x, -this.eye, this.pos.y);
    m.rotation.set(-this.pitch, this.yaw, 0);
    m.setViewOffset(w, h, this.insetNow.right / 2, -this.insetNow.bottom / 2, w, h);
    m.updateMatrixWorld();
    this.mats.mirror.matrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    for (const f of this.floors) f.visible = false;
    this.renderer.setRenderTarget(this.mirrorTarget);
    this.renderer.render(this.scene, m);
    this.renderer.setRenderTarget(null);
    for (const f of this.floors) f.visible = true;
  }

  /** Fluidité d'abord : si les images tardent, on allège par paliers la définition puis les reflets. « ?hd » dans l'adresse l'empêche. */
  private adapt(ms: number) {
    if (ms > 3000) return; // onglet resté en arrière-plan
    this.slow.frames++;
    this.slow.time += ms;
    // Très lent : inutile d'attendre vingt images.
    if (this.slow.frames < 20 && this.slow.time < 900) return;
    const average = this.slow.time / this.slow.frames;
    const enough = this.slow.frames >= 5;
    this.slow = { time: 0, frames: 0 };
    if (!enough && average < 200) return;
    if (average < 22 || new URLSearchParams(location.search).has("hd")) return;
    if (this.pixelRatio > 1) this.pixelRatio = average > 45 ? 1 : Math.max(1, this.pixelRatio * 0.8);
    else if (this.mirrorScale > 0.3) this.mirrorScale = 0.3;
    else if (this.mats.mirror.on.value && average > 28) this.mats.mirror.on.value = 0;
    else if (this.pixelRatio > 0.65 && average > 28) this.pixelRatio = Math.max(0.65, this.pixelRatio * 0.8);
    else return;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.resize();
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.abort.abort();
    this.observer.disconnect();
    this.photo?.dispose();
    this.arts.forEach((a) => a.material.map?.dispose());
    this.trash.forEach((x) => x.dispose());
    this.mirrorTarget.dispose();
    this.mats.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
