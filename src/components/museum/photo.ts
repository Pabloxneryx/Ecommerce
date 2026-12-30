// Rendu photo : dès que le regard s'arrête, l'image est recalculée par lancer de chemins et s'affine en continu.
import * as THREE from "three";
import { MeshBVH, MeshBVHUniformStruct, SAH } from "three-mesh-bvh";
import { grade, type LightScene, type Lighting, type Vec } from "./lighting";
import { cleanFragment, quadVertex, showFragment, traceFragment } from "./photo.glsl";

export type PhotoRoom = { z: number; zN: number; scene: LightScene; light: Lighting; /** Vitrage : couleur, et ciel visible ou verre laiteux. */ pane: Vec; sky: boolean };
/** Rôle d'un objet dans le rendu photo, posé dans userData.photo. */
export type PhotoRole = "skip" | "art" | "label";

/** Téléphones et tablettes : textures et finesse réduites, pour ménager mémoire et batterie. */
const light = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
/** Passes par image : le débruiteur fait le reste. */
export const SAMPLES = light ? 16 : 64;
/** Une image n'est jamais calculée plus longtemps que cela, en millisecondes. */
export const TIME_LIMIT = 5000;
const SIZE = light ? 512 : 1024;
const pause = () => new Promise((ok) => setTimeout(ok));

type Layer = { texture: THREE.Texture; relief: { normal: THREE.Texture | null; orm: THREE.Texture | null; metal: boolean } | null };

/** Copie une image dans une couche carrée, avec son recadrage. */
function paint(ctx: CanvasRenderingContext2D, t: THREE.Texture | null, w: number, h: number, crop = false) {
  const image = t?.image as (CanvasImageSource & { width: number; height: number }) | undefined;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (!t || !image) return null;
  if (t.flipY) ctx.setTransform(1, 0, 0, -1, 0, h);
  const [rx, ry, ox, oy] = crop ? [t.repeat.x, t.repeat.y, t.offset.x, t.offset.y] : [1, 1, 0, 0];
  ctx.drawImage(image, ox * image.width, (1 - oy - ry) * image.height, rx * image.width, ry * image.height, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h).data;
}

function layers(w: number, h: number, depth: number, srgb: boolean, anisotropy: number) {
  const t = new THREE.DataArrayTexture(new Uint8Array(w * h * 4 * depth), w, h, depth);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = anisotropy;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function dataTexture(data: Float32Array<ArrayBuffer>, w: number, h: number) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
}

export class PhotoRenderer {
  /** Images complètes accumulées. */
  samples = 0;
  private quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)));
  private stage = new THREE.Scene();
  private camera = new THREE.OrthographicCamera();
  private targets: THREE.WebGLRenderTarget[] = [];
  private tracer: THREE.RawShaderMaterial;
  private display: THREE.RawShaderMaterial;
  private cleaner: THREE.RawShaderMaterial;
  private clean: THREE.WebGLRenderTarget[] = [];
  private bvh = new MeshBVHUniformStruct();
  private trash: { dispose: () => void }[] = [];
  private arts: { layer: number; material: THREE.MeshBasicMaterial; drawn: THREE.Texture | null }[] = [];
  private artLayers!: THREE.DataArrayTexture;
  private canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  private sent = false;
  /** Hauteur des bandes, en lignes : petite au départ, elle grandit si la carte graphique suit. */
  private rows = 48;
  private queue: { fence: WebGLSync; rows: number }[] = [];
  private lastDone = 0;
  private tile = 0;

  static supported(renderer: THREE.WebGLRenderer) {
    const gl = renderer.getContext();
    return Boolean(gl.getExtension("EXT_color_buffer_float")) && gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) >= 16 && renderer.capabilities.maxTextureSize >= 4096;
  }

  private constructor(private renderer: THREE.WebGLRenderer) {
    const common = { glslVersion: THREE.GLSL3, vertexShader: quadVertex, depthTest: false, depthWrite: false };
    this.tracer = new THREE.RawShaderMaterial({
      ...common, fragmentShader: traceFragment, blending: THREE.NoBlending,
      defines: { BOUNCES: light ? 3 : 4 },
      uniforms: Object.fromEntries(["attrs", "records", "surfaceMap", "reliefMap", "artMap", "labelMap", "lightMaps", "focusMap", "skyMap", "previous", "previousAlbedo", "previousNormal"].map((k) => [k, { value: null }])),
    });
    Object.assign(this.tracer.uniforms, {
      bvh: { value: this.bvh }, invProjection: { value: new THREE.Matrix4() }, cameraWorld: { value: new THREE.Matrix4() }, resolution: { value: new THREE.Vector2() },
      pixelAngle: { value: 0.001 }, focusLayer: { value: -1 }, sampleIndex: { value: 0 }, roomCount: { value: 0 },
    });
    this.display = new THREE.RawShaderMaterial({ ...common, fragmentShader: showFragment, transparent: true, uniforms: { image: { value: null }, albedo: { value: null }, raw: { value: null }, fade: { value: 0 } } });
    const { invProjection, cameraWorld } = this.tracer.uniforms;
    this.cleaner = new THREE.RawShaderMaterial({ ...common, fragmentShader: cleanFragment, blending: THREE.NoBlending, uniforms: { image: { value: null }, albedo: { value: null }, normals: { value: null }, stride: { value: 1 }, first: { value: 1 }, noise: { value: 1 }, invProjection, cameraWorld } });
    this.quad.frustumCulled = false;
    this.stage.add(this.quad);
  }

  /** Prépare la salle : géométrie, matières et lumières. Rend la main régulièrement au navigateur. */
  static async create(renderer: THREE.WebGLRenderer, scene: THREE.Scene, rooms: PhotoRoom[], sky: THREE.Texture | null, alive: () => boolean) {
    const p = new PhotoRenderer(renderer);
    try {
      await p.gather(scene, rooms, sky, alive);
      if (!alive()) throw new Error("annulé");
      p.quad.material = p.tracer;
      await renderer.compileAsync(p.stage, p.camera);
      if (!alive()) throw new Error("annulé");
      const gl = renderer.getContext();
      const { currentProgram } = renderer.properties.get(p.tracer) as { currentProgram?: { program: WebGLProgram } };
      if (!currentProgram || !gl.getProgramParameter(currentProgram.program, gl.LINK_STATUS)) throw new Error("programme refusé par la carte graphique");
      return p;
    } catch (e) {
      p.dispose();
      if (alive()) console.warn("Rendu photo indisponible :", e);
      return null;
    }
  }

  private keep<T extends { dispose: () => void }>(x: T) { this.trash.push(x); return x; }

  private async gather(scene: THREE.Scene, rooms: PhotoRoom[], sky: THREE.Texture | null, alive: () => boolean) {
    scene.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    scene.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.userData.photo !== "skip") meshes.push(o as THREE.Mesh); });
    const corners = meshes.reduce((n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count), 0);
    const position = new Float32Array(corners * 3);
    const height = Math.ceil((corners * 3) / 4096);
    const attrs = new Float32Array(4096 * height * 4);

    const surfaces = new Map<string, number>();
    const surfaceList: Layer[] = [];
    const lights = new Map<THREE.Texture, number>();
    const labels: THREE.Texture[] = [];
    const materials = new Map<string, number>();
    const records: number[] = [];
    const register = (mesh: THREE.Mesh) => {
      const m = mesh.material as THREE.MeshStandardMaterial;
      const role = mesh.userData.photo as PhotoRole | undefined;
      const known = materials.get(m.uuid);
      if (known !== undefined) return known;
      const id = materials.size;
      materials.set(m.uuid, id);
      const basic = !m.isMeshStandardMaterial;
      let [surface, relief, art, light] = [-1, -1, -1, -1];
      if (role === "art") { art = this.arts.length; this.arts.push({ layer: art, material: m as unknown as THREE.MeshBasicMaterial, drawn: null }); }
      else if (role === "label" && m.map) { art = labels.length; labels.push(m.map); }
      else if (m.map || m.normalMap) {
        const [n, orm] = basic ? [null, null] : [m.normalMap, m.roughnessMap];
        const key = [m.map, n, orm].map((t) => t?.source.uuid).join();
        surface = surfaces.get(key) ?? surfaceList.length;
        if (!surfaces.has(key)) { surfaces.set(key, surface); surfaceList.push({ texture: m.map!, relief: basic ? null : { normal: n, orm, metal: m.metalnessMap !== null } }); }
        if (!basic) relief = surface;
      }
      if (m.lightMap) { light = lights.get(m.lightMap) ?? lights.size; lights.set(m.lightMap, light); }
      const c = m.color;
      const size = m.lightMap?.image as { width: number; height: number } | undefined;
      // Les œuvres sont grisées tant que leur image n'est pas arrivée : leur couche porte déjà ce gris.
      records.push(
        ...(role === "art" ? [1, 1, 1] : [c.r, c.g, c.b]), role ? 2 : basic ? 1 : 0,
        m.roughness ?? 1, m.metalness ?? 0, m.normalMap ? m.normalScale.x : 0, m.transparent || m.alphaTest > 0 ? 1 : 0,
        m.map || relief < 0 ? surface : -1, relief, art, light,
        (size?.width ?? 0) / 256, (size?.height ?? 0) / 256, role === "label" ? 1 : 0, m.vertexColors ? 1 : 0,
      );
      return id;
    };

    const [p, n, e1, e2, t] = Array.from({ length: 5 }, () => new THREE.Vector3());
    const tri = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const uv = [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()];
    const normal = new THREE.Matrix3();
    let at = 0;
    let since = performance.now();
    for (const mesh of meshes) {
      const id = register(mesh);
      const g = mesh.geometry;
      const m = mesh.material as THREE.MeshStandardMaterial;
      const { position: P, normal: N, uv: U, uv1: L, color: C } = g.attributes as Record<string, THREE.BufferAttribute | undefined> & { position: THREE.BufferAttribute };
      normal.getNormalMatrix(mesh.matrixWorld);
      const map = mesh.userData.photo ? null : m.map ?? m.normalMap ?? null;
      if (map?.matrixAutoUpdate) map.updateMatrix();
      const count = g.index?.count ?? P.count;
      for (let i = 0; i + 2 < count; i += 3) {
        const v = [0, 1, 2].map((k) => (g.index ? g.index.getX(i + k) : i + k));
        for (let k = 0; k < 3; k++) {
          tri[k].fromBufferAttribute(P, v[k]).applyMatrix4(mesh.matrixWorld);
          if (U) uv[k].fromBufferAttribute(U, v[k]); else uv[k].set(0, 0);
          if (map) uv[k].applyMatrix3(map.matrix);
        }
        e1.subVectors(tri[1], tri[0]);
        e2.subVectors(tri[2], tri[0]);
        const [u1, v1, u2, v2] = [uv[1].x - uv[0].x, uv[1].y - uv[0].y, uv[2].x - uv[0].x, uv[2].y - uv[0].y];
        const det = u1 * v2 - u2 * v1;
        const area = p.crossVectors(e1, e2).length();
        t.copy(e1).multiplyScalar(v2).addScaledVector(e2, -v1).multiplyScalar(det < 0 ? -1 : 1);
        if (Math.abs(det) < 1e-12 || t.lengthSq() < 1e-14) t.set(0, 0, 0); else t.normalize();
        if (det < 0) t.multiplyScalar(2);
        const metres = Math.abs(det) > 1e-12 ? Math.sqrt(area / Math.abs(det)) : 1;
        for (let k = 0; k < 3; k++, at++) {
          tri[k].toArray(position, at * 3);
          if (N) n.fromBufferAttribute(N, v[k]).applyMatrix3(normal).normalize(); else n.crossVectors(e1, e2).normalize();
          // Sans relief, la tangente ne sert pas : sa place porte la teinte du sommet.
          if (m.vertexColors && C) t.fromBufferAttribute(C, v[k]);
          attrs.set([n.x, n.y, n.z, id, t.x, t.y, t.z, metres, uv[k].x, uv[k].y, L ? L.getX(v[k]) : 0, L ? L.getY(v[k]) : 0], at * 12);
        }
        if ((i & 1023) === 0 && performance.now() - since > 12) { await pause(); if (!alive()) return; since = performance.now(); }
      }
    }
    await pause();
    const geometry = this.keep(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(position.subarray(0, at * 3), 3)));
    this.bvh.updateFrom(new MeshBVH(geometry, { strategy: SAH, targetLeafSize: 4, maxDepth: 44 }));
    await pause();

    const u = this.tracer.uniforms;
    u.attrs.value = this.keep(dataTexture(attrs, 4096, height));

    // Matières photographiées : une couche par surface.
    const anisotropy = 1;
    const color = this.keep(layers(SIZE, SIZE, Math.max(1, surfaceList.length), true, anisotropy));
    const relief = this.keep(layers(SIZE, SIZE, Math.max(1, surfaceList.length), false, anisotropy));
    const ctx = this.canvas;
    ctx.canvas.width = ctx.canvas.height = SIZE;
    const bytes = SIZE * SIZE * 4;
    for (const [i, s] of surfaceList.entries()) {
      const c = paint(ctx, s.texture, SIZE, SIZE);
      if (c) (color.image.data as Uint8Array).set(c, i * bytes);
      if (s.relief) {
        const out = (relief.image.data as Uint8Array).subarray(i * bytes, (i + 1) * bytes);
        const a = paint(ctx, s.relief.normal, SIZE, SIZE);
        for (let k = 0; k < bytes; k += 4) { out[k] = a ? a[k] : 128; out[k + 1] = a ? a[k + 1] : 128; out[k + 2] = out[k + 3] = 255; }
        const o = paint(ctx, s.relief.orm, SIZE, SIZE);
        if (o) for (let k = 0; k < bytes; k += 4) { out[k + 2] = o[k + 1]; if (s.relief.metal) out[k + 3] = o[k + 2]; }
      }
      await pause();
      if (!alive()) return;
    }
    [u.surfaceMap.value, u.reliefMap.value] = [color, relief];

    const [lw, lh] = labels.length > 24 || light ? [512, 288] : [1024, 576];
    const labelMap = this.keep(layers(lw, lh, Math.max(1, labels.length), true, anisotropy));
    ctx.canvas.width = lw;
    ctx.canvas.height = lh;
    labels.forEach((l, i) => { const c = paint(ctx, l, lw, lh); if (c) (labelMap.image.data as Uint8Array).set(c, i * lw * lh * 4); });
    u.labelMap.value = labelMap;
    const side = this.arts.length > 20 ? 512 : SIZE;
    this.artLayers = this.keep(layers(side, side, Math.max(1, this.arts.length), true, anisotropy));
    const grey = this.artLayers.image.data as Uint8Array;
    for (let i = 0; i < grey.length; i += 4) { grey[i] = 119; grey[i + 1] = 116; grey[i + 2] = 109; grey[i + 3] = 255; }
    u.artMap.value = this.artLayers;

    const baked = this.keep(new THREE.DataArrayTexture(new Uint16Array(256 * 256 * 4 * Math.max(1, lights.size)), 256, 256, Math.max(1, lights.size)));
    baked.type = THREE.HalfFloatType;
    baked.minFilter = baked.magFilter = THREE.LinearFilter;
    for (const [l, i] of lights) {
      const { width, height: h, data } = l.image as unknown as { width: number; height: number; data: Uint16Array };
      for (let y = 0; y < h; y++) (baked.image.data as unknown as Uint16Array).set(data.subarray(y * width * 4, (y + 1) * width * 4), (i * 65536 + y * 256) * 4);
    }
    baked.needsUpdate = true;
    u.lightMaps.value = baked;
    const blank = this.keep(dataTexture(new Float32Array([1, 1, 1, 1]), 1, 1));
    u.skyMap.value = sky ?? blank;
    u.focusMap.value = blank;

    // Salles et lumières.
    const roomRow: number[] = [];
    const lightRow: number[] = [];
    let count = 0;
    for (const r of rooms) {
      const { scene: s, light: l0 } = r;
      const first = count;
      const add = (c: Vec, kind: number, b: number[], d: number[]) => { lightRow.push(...grade(l0, c), kind, ...b, ...d); count++; };
      for (const g of s.glass) add(s.sky, 0, [g.x0, g.z0 + r.z, g.x1, g.z1 + r.z], [0, 0, 0, 0]);
      if (s.sun) add(s.sun.power, 1, [...s.sun.dir, 0], [0, 0, 0, 0]);
      for (const l of s.spots) add(l.power, 2, [l.pos[0], l.pos[1], l.pos[2] + r.z, l.inner], [...l.dir, l.outer]);
      roomRow.push(r.zN, 0, 0, 0, ...r.pane, r.sky ? 1 : 0, first, count - first, s.H, 0);
    }
    // Une fois envoyées à la carte graphique, ces copies ne servent plus.
    for (const t of [color, relief, labelMap, baked, u.attrs.value as THREE.DataTexture]) t.onUpdate = () => { (t.image as { data: unknown }).data = null; };
    const width = Math.max(records.length, roomRow.length, lightRow.length) / 4;
    const all = new Float32Array(width * 4 * 3);
    [records, roomRow, lightRow].forEach((row, i) => all.set(row, i * width * 4));
    u.records.value = this.keep(dataTexture(all, width, 3));
    u.roomCount.value = rooms.length;
  }

  /** Recopie les œuvres arrivées depuis le dernier arrêt. L'œuvre regardée garde sa pleine définition. */
  private refreshArts(focus: THREE.Material | null) {
    const u = this.tracer.uniforms;
    u.focusLayer.value = -1;
    const { width: side } = this.artLayers.image;
    const ctx = this.canvas;
    let changed = false;
    for (const a of this.arts) {
      const map = a.material.map;
      if (!map) continue;
      if (a.material === focus && map.repeat.x === 1 && map.repeat.y === 1) { u.focusLayer.value = a.layer; u.focusMap.value = map; }
      if (a.drawn === map) continue;
      if (ctx.canvas.width !== side || ctx.canvas.height !== side) ctx.canvas.width = ctx.canvas.height = side;
      const c = paint(ctx, map, side, side, true);
      if (!c) continue;
      (this.artLayers.image.data as Uint8Array).set(c, a.layer * side * side * 4);
      if (this.sent) this.artLayers.addLayerUpdate(a.layer); // le premier envoi doit comprendre toutes les couches
      a.drawn = map;
      changed = true;
    }
    if (changed) this.artLayers.needsUpdate = true;
    this.sent = true;
  }

  /** Nouveau point de vue : l'accumulation repart de zéro. */
  start(camera: THREE.PerspectiveCamera, focus: THREE.Material | null) {
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const k = Math.min(1, Math.sqrt((light ? 700_000 : 1_700_000) / (size.x * size.y)));
    const [w, h] = [Math.max(2, Math.round(size.x * k)), Math.max(2, Math.round(size.y * k))];
    if (!this.targets.length) {
      const options = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false } as const;
      this.targets = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, { ...options, count: 3 }));
      this.targets.forEach((t) => { t.textures[0].type = THREE.FloatType; });
      this.clean = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, { ...options, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
    }
    [...this.targets, ...this.clean].forEach((t) => { if (t.width !== w || t.height !== h) t.setSize(w, h); });
    this.refreshArts(focus);
    camera.updateMatrixWorld();
    const u = this.tracer.uniforms;
    u.invProjection.value.copy(camera.projectionMatrixInverse);
    u.cameraWorld.value.copy(camera.matrixWorld);
    u.resolution.value.set(w, h);
    u.pixelAngle.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / h;
    this.samples = this.tile = 0;
  }

  /**
   * Garde la carte graphique occupée sans la noyer : deux bandes en attente au plus, d'une trentaine de millisecondes
   * chacune. Leur hauteur suit le débit réellement constaté. Vrai si une passe complète vient d'être lancée.
   */
  step(now: number) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    let done = 0;
    while (this.queue.length && gl.clientWaitSync(this.queue[0].fence, 0, 0) !== gl.TIMEOUT_EXPIRED) {
      const { fence, rows } = this.queue.shift()!;
      gl.deleteSync(fence);
      done += rows;
    }
    if (done) {
      const spent = Math.max(4, now - this.lastDone);
      this.rows = THREE.MathUtils.clamp((done * 30) / spent, Math.max(8, this.rows * 0.4), Math.min(this.targets[0].height, this.rows * 2));
      this.lastDone = now;
    }
    if (!this.queue.length) this.lastDone = now;
    let complete = false;
    while (this.queue.length < 2 && this.samples < SAMPLES) {
      const { rows, pass } = this.part();
      complete ||= pass;
      this.queue.push({ fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!, rows });
    }
    gl.flush();
    return complete;
  }

  private part() {
    const [previous, next] = this.targets;
    const u = this.tracer.uniforms;
    [u.previous.value, u.previousAlbedo.value, u.previousNormal.value] = previous.textures;
    u.sampleIndex.value = this.samples;
    const from = this.tile;
    const to = Math.min(next.height, from + Math.round(this.rows));
    next.scissorTest = true;
    next.scissor.set(0, from, next.width, to - from);
    this.draw(this.tracer, next);
    this.tile = to;
    const rows = to - from;
    if (to < next.height) return { rows, pass: false };
    this.tile = 0;
    this.samples++;
    this.targets.reverse();
    return { rows, pass: true };
  }

  /** Affiche l'image accumulée par-dessus la vue temps réel. */
  show(fade: number) {
    const [raw, albedo, normals] = this.targets[0].textures;
    const u = this.cleaner.uniforms;
    let from: THREE.Texture = raw;
    [u.albedo.value, u.normals.value] = [albedo, normals];
    for (const [i, stride] of [1, 2, 4, 8].entries()) {
      [u.image.value, u.stride.value, u.first.value, u.noise.value] = [from, stride, i === 0 ? 1 : 0, 3.2 / Math.sqrt(this.samples) / (i + 1)];
      this.draw(this.cleaner, this.clean[i % 2]);
      from = this.clean[i % 2].texture;
    }
    Object.assign(this.display.uniforms, { image: { value: from }, albedo: { value: albedo }, raw: { value: raw } });
    this.display.uniforms.fade.value = fade;
    this.draw(this.display, null);
  }

  private draw(material: THREE.Material, target: THREE.WebGLRenderTarget | null) {
    const { autoClear } = this.renderer;
    this.renderer.autoClear = false;
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.stage, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.autoClear = autoClear;
  }

  dispose() {
    this.trash.forEach((x) => x.dispose());
    [...this.targets, ...this.clean].forEach((t) => t.dispose());
    this.cleaner.dispose();
    this.bvh.dispose();
    this.tracer.dispose();
    this.display.dispose();
    this.quad.geometry.dispose();
  }
}
