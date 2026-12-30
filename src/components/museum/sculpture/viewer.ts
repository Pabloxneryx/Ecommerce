// Vue d'une sculpture seule, à tourner sous tous les angles : fiche d'administration, examen de près et image de couverture.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { FinishId } from "@/lib/museum/types";
import type { SculptureMesh } from "./format";
import { keyed, sculptureGeometry, sculptureMaterial, type Keys } from "./finish";
import "../materials"; // même rendu des couleurs que dans les salles

/** Petit studio photo : fond clair, grande source douce au-dessus, réflecteurs sur les côtés. */
function studio(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  const panel = (w: number, h: number, x: number, y: number, z: number, k: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  s.background = new THREE.Color(0.42, 0.415, 0.4);
  panel(6, 6, 0, 6, 1, 3.4);
  panel(2, 6, -6, 1, 2, 3.2);
  panel(2, 5, 6, 1, 1, 1.4);
  panel(14, 14, 0, -5, 0, 0.3);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(s, 0.02);
  s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
  pmrem.dispose();
  return env;
}

const keys = (): Keys => [
  { dir: new THREE.Vector3(-0.55, 0.65, 0.6).normalize(), color: new THREE.Color(2.3, 2.2, 2.05) },
  { dir: new THREE.Vector3(0.75, 0.25, -0.5).normalize(), color: new THREE.Color(0.7, 0.75, 0.85) },
];

export class SculptureViewer {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.01, 60);
  private controls: OrbitControls;
  private env: THREE.WebGLRenderTarget;
  private object: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null = null;
  private observer: ResizeObserver;
  private raf = 0;
  private dirty = true;
  private turn = 0;
  private radius = 1;

  constructor(private host: HTMLElement, background: string, private onChange: () => void = () => {}) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.toneMapping = THREE.CustomToneMapping;
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.domElement.className = "block h-full w-full touch-none cursor-grab active:cursor-grabbing";
    host.appendChild(this.renderer.domElement);
    this.scene.background = new THREE.Color(background);
    this.env = studio(this.renderer);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, { enableDamping: true, enablePan: false, minPolarAngle: 0.15, maxPolarAngle: Math.PI * 0.62, zoomSpeed: 0.8 });
    this.controls.addEventListener("change", () => { this.dirty = true; });
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();
    const tick = () => { this.raf = requestAnimationFrame(tick); this.controls.update(); if (this.dirty) { this.dirty = false; this.renderer.render(this.scene, this.camera); } };
    tick();
  }

  /** Montre une sculpture. height : en mètres, pour l'échelle des veines et de la patine. */
  async show(mesh: SculptureMesh, finish: FinishId, height: number, keepView = false) {
    const turn = ++this.turn;
    const material = keyed(await sculptureMaterial(mesh, finish), keys(), true);
    if (turn !== this.turn) return material.dispose();
    material.envMap = this.env.texture;
    const next = new THREE.Mesh(sculptureGeometry(mesh, finish, height), material);
    this.clear();
    // Taille d'affichage constante, quelle que soit la taille réelle.
    next.scale.setScalar(1 / height);
    next.position.y = -0.5;
    this.scene.add(next);
    this.object = next;
    next.geometry.computeBoundingSphere();
    this.radius = next.geometry.boundingSphere!.radius / height;
    if (!keepView) this.reset();
    this.dirty = true;
    this.onChange();
  }

  private reset() {
    const fit = this.radius / Math.sin(THREE.MathUtils.degToRad(this.camera.fov / 2)) / Math.min(1, this.camera.aspect);
    this.controls.target.set(0, 0, 0);
    this.camera.position.set(0.42, 0.2, 0.88).normalize().multiplyScalar(fit * 1.02);
    this.controls.minDistance = this.radius * 0.6;
    this.controls.maxDistance = fit * 1.6;
    this.controls.update();
  }

  zoom(k: number) {
    const d = THREE.MathUtils.clamp(this.camera.position.length() * k, this.controls.minDistance, this.controls.maxDistance);
    this.camera.position.setLength(d);
    this.dirty = true;
  }

  private resize() {
    const [w, h] = [this.host.clientWidth || 1, this.host.clientHeight || 1];
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  /** Image de couverture, au format 4:5, sculpture vue légèrement de côté. */
  async poster(): Promise<File> {
    const [w, h] = [1200, 1500];
    const ratio = this.renderer.getPixelRatio();
    const saved = this.camera.position.clone();
    const distance = [this.controls.minDistance, this.controls.maxDistance];
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.reset();
    this.camera.position.multiplyScalar(0.97);
    this.renderer.render(this.scene, this.camera);
    const blob = await new Promise<Blob | null>((ok) => this.renderer.domElement.toBlob(ok, "image/jpeg", 0.92));
    this.renderer.setPixelRatio(ratio);
    this.camera.position.copy(saved);
    [this.controls.minDistance, this.controls.maxDistance] = distance;
    this.resize();
    if (!blob) throw new Error("l'image de la sculpture n'a pas pu être créée");
    return new File([blob], "sculpture.jpg", { type: "image/jpeg" });
  }

  private clear() {
    if (!this.object) return;
    this.scene.remove(this.object);
    this.object.geometry.dispose();
    this.object.material.dispose();
    this.object = null;
  }

  dispose() {
    this.turn++;
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    this.controls.dispose();
    this.clear();
    this.env.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
