/** Detect near-planar geometry from axis-aligned bounding-box spans (STL, VTU, ZIP→VTU, etc.). */

export type GeometryPlaneInfo = {
  label: "XY" | "YZ" | "XZ" | "3D";
  axis: "X" | "Y" | "Z" | null;
  confidence: "high" | "medium" | "low";
};

export type AxisSummary = {
  x: number;
  y: number;
  z: number;
  primary: "X" | "Y" | "Z";
  secondary: "X" | "Y" | "Z";
  thin: "X" | "Y" | "Z";
};

export type BoundsSize = { x: number; y: number; z: number };

export const DEFAULT_GEOMETRY_PLANE: GeometryPlaneInfo = {
  label: "3D",
  axis: null,
  confidence: "low",
};

/** VTK-style bounds `[xmin, xmax, ymin, ymax, zmin, zmax]`. */
export function sizeFromVtkBounds(bounds: number[] | null | undefined): BoundsSize | null {
  if (!Array.isArray(bounds) || bounds.length !== 6) return null;
  const x = Math.abs(Number(bounds[1]) - Number(bounds[0]));
  const y = Math.abs(Number(bounds[3]) - Number(bounds[2]));
  const z = Math.abs(Number(bounds[5]) - Number(bounds[4]));
  if (![x, y, z].every((v) => Number.isFinite(v))) return null;
  return { x, y, z };
}

export function detectGeometryPlane(size: BoundsSize): GeometryPlaneInfo {
  const dims = [
    { axis: "X" as const, value: Math.abs(size.x) },
    { axis: "Y" as const, value: Math.abs(size.y) },
    { axis: "Z" as const, value: Math.abs(size.z) },
  ];
  dims.sort((a, b) => a.value - b.value);

  const thinnest = dims[0];
  const middle = dims[1];
  const thickest = dims[2];
  const thinToMiddle = thinnest.value / Math.max(middle.value, 1e-9);
  const thinToThickest = thinnest.value / Math.max(thickest.value, 1e-9);

  if (thinToMiddle <= 0.2 || thinToThickest <= 0.12) {
    const confidence: GeometryPlaneInfo["confidence"] =
      thinToMiddle <= 0.08 || thinToThickest <= 0.05
        ? "high"
        : thinToMiddle <= 0.14
          ? "medium"
          : "low";

    if (thinnest.axis === "X") return { label: "YZ", axis: "X", confidence };
    if (thinnest.axis === "Y") return { label: "XZ", axis: "Y", confidence };
    return { label: "XY", axis: "Z", confidence };
  }

  return { label: "3D", axis: null, confidence: "low" };
}

export function buildAxisSummary(size: BoundsSize): AxisSummary {
  const dims = [
    { axis: "X" as const, value: Math.abs(size.x) },
    { axis: "Y" as const, value: Math.abs(size.y) },
    { axis: "Z" as const, value: Math.abs(size.z) },
  ].sort((a, b) => b.value - a.value);

  return {
    x: Math.abs(size.x),
    y: Math.abs(size.y),
    z: Math.abs(size.z),
    primary: dims[0].axis,
    secondary: dims[1].axis,
    thin: dims[2].axis,
  };
}

export function analyzeBounds(bounds: number[] | null | undefined): {
  plane: GeometryPlaneInfo;
  axisSummary: AxisSummary | null;
} {
  const size = sizeFromVtkBounds(bounds);
  if (!size) {
    return { plane: DEFAULT_GEOMETRY_PLANE, axisSummary: null };
  }
  return {
    plane: detectGeometryPlane(size),
    axisSummary: buildAxisSummary(size),
  };
}

/**
 * Camera preset that looks straight at a near-planar body.
 * Thin axis is the view normal (e.g. XY body → thin Z → "front" / +Z view).
 */
export type PlaneCameraPreset = "front" | "top" | "side";

export function cameraPresetForGeometryPlane(plane: GeometryPlaneInfo): PlaneCameraPreset | null {
  switch (plane.label) {
    case "XY":
      return "front";
    case "XZ":
      return "top";
    case "YZ":
      return "side";
    default:
      return null;
  }
}

/** Apply preset on a centered Three.js orbit view (target at origin). */
export function applyPlaneCameraPresetThree(
  camera: { position: { set: (x: number, y: number, z: number) => void }; lookAt: (x: number, y: number, z: number) => void },
  preset: PlaneCameraPreset,
  distance: number
): void {
  if (preset === "front") camera.position.set(0, 0, distance);
  else if (preset === "top") camera.position.set(0, distance, 0);
  else camera.position.set(distance, 0, 0);
  camera.lookAt(0, 0, 0);
}

/** Apply preset on a VTK camera focused at dataset center. */
export function applyPlaneCameraPresetVtk(
  cam: {
    setPosition: (x: number, y: number, z: number) => void;
    setFocalPoint: (x: number, y: number, z: number) => void;
    setViewUp?: (x: number, y: number, z: number) => void;
  },
  preset: PlaneCameraPreset,
  center: [number, number, number],
  distance: number
): void {
  const [cx, cy, cz] = center;
  if (preset === "front") {
    cam.setPosition(cx, cy, cz + distance);
    cam.setViewUp?.(0, 1, 0);
  } else if (preset === "top") {
    cam.setPosition(cx, cy + distance, cz);
    cam.setViewUp?.(0, 0, 1);
  } else {
    cam.setPosition(cx + distance, cy, cz);
    cam.setViewUp?.(0, 0, 1);
  }
  cam.setFocalPoint(cx, cy, cz);
}

/** Extra margin so the mesh appears fully in frame (not tight/zoomed). */
export const CAMERA_FIT_PADDING = 2.85;

export function cameraDistanceForBounds(
  size: BoundsSize,
  padding: number = CAMERA_FIT_PADDING
): number {
  const dx = Math.abs(size.x);
  const dy = Math.abs(size.y);
  const dz = Math.abs(size.z);
  const maxDim = Math.max(dx, dy, dz, 1e-9);
  const diagonal = Math.sqrt(dx * dx + dy * dy + dz * dz);
  return Math.max(maxDim, diagonal * 0.65) * padding;
}

type VtkCameraLike = {
  setPosition: (x: number, y: number, z: number) => void;
  setFocalPoint: (x: number, y: number, z: number) => void;
  setViewUp?: (x: number, y: number, z: number) => void;
};

/** Frame a VTK dataset with comfortable padding (avoids default tight resetCamera). */
export function fitVtkCameraToBounds(
  renderer: {
    getActiveCamera: () => VtkCameraLike;
    resetCameraClippingRange?: () => void;
  },
  bounds: number[],
  padding: number = CAMERA_FIT_PADDING
): { center: [number, number, number]; distance: number } {
  const cx = (bounds[0] + bounds[1]) / 2;
  const cy = (bounds[2] + bounds[3]) / 2;
  const cz = (bounds[4] + bounds[5]) / 2;
  const center: [number, number, number] = [cx, cy, cz];
  const size = sizeFromVtkBounds(bounds);
  const distance = size ? cameraDistanceForBounds(size, padding) : 1;
  const cam = renderer.getActiveCamera();
  const preset = size ? cameraPresetForGeometryPlane(detectGeometryPlane(size)) : null;
  if (preset) {
    applyPlaneCameraPresetVtk(cam, preset, center, distance);
  } else {
    cam.setPosition(cx + distance * 0.72, cy + distance * 0.58, cz + distance * 0.72);
    cam.setFocalPoint(cx, cy, cz);
    cam.setViewUp?.(0, 0, 1);
  }
  renderer.resetCameraClippingRange?.();
  return { center, distance };
}
