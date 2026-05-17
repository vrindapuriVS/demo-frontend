import type { AxisSummary, GeometryPlaneInfo } from "./geometryPlane";

export function GeometryPlaneBadge({ plane }: { plane: GeometryPlaneInfo }) {
  return (
    <span className="shrink-0 rounded-full bg-slate-900/70 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-200 ring-1 ring-slate-700/80">
      Plane: {plane.label}
      {plane.axis ? ` (thin ${plane.axis})` : ""}
    </span>
  );
}

export function GeometryAxisIdentificationSection({
  plane,
  axisSummary,
}: {
  plane: GeometryPlaneInfo;
  axisSummary: AxisSummary | null;
}) {
  return (
    <section className="space-y-2">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Axis Identification</p>
      <div className="space-y-1 rounded-md border border-slate-800 bg-slate-900/70 p-2 text-[11px]">
        <p className="text-slate-300">X axis: Left ↔ Right</p>
        <p className="text-slate-300">Y axis: Bottom ↔ Top</p>
        <p className="text-slate-300">Z axis: Back ↔ Front</p>
        <p className="mt-1 rounded border border-sky-700/70 bg-sky-900/35 px-2 py-1 text-[11px] font-semibold text-sky-200">
          Near-planar: {plane.label}
          {plane.axis ? ` (thin ${plane.axis})` : ""}
        </p>
        {axisSummary && (
          <>
            <p className="pt-1 text-slate-400">
              Span: X={axisSummary.x.toFixed(3)}, Y={axisSummary.y.toFixed(3)}, Z={axisSummary.z.toFixed(3)}
            </p>
            <p className="text-slate-400">
              Dominant: {axisSummary.primary} | Secondary: {axisSummary.secondary} | Thin: {axisSummary.thin}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
