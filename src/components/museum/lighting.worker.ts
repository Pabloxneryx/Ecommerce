import { solveLighting, type LightScene } from "./lighting";

const scope = self as unknown as { onmessage: (e: MessageEvent<{ id: number; scene: LightScene }>) => void; postMessage: (m: unknown, t: Transferable[]) => void };
scope.onmessage = ({ data: { id, scene } }) => {
  const result = solveLighting(scene);
  scope.postMessage({ id, result }, Object.values(result.maps).map((m) => m.data.buffer as ArrayBuffer));
};
