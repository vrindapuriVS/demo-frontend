export type CoefficientIterationRow = {
  iteration: number;
  cd: number;
  cl: number;
};

export type ResidualSeries = {
  xLabel: string;
  yLabel: string;
  source?: string;
  series: Array<{ key: string; label: string; values: number[] }>;
};

const splitColumns = (line: string) =>
  line
    .trim()
    .split(/\s+/)
    .map((v) => v.trim())
    .filter(Boolean);

export function parseCoefficientDat(text: string): CoefficientIterationRow[] {
  const rows: CoefficientIterationRow[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const cols = splitColumns(line);
    if (cols.length < 5) continue;
    const iteration = Number(cols[0]);
    const cd = Number(cols[1]);
    const cl = Number(cols[4]);
    if (!Number.isFinite(iteration) || !Number.isFinite(cd) || !Number.isFinite(cl)) continue;
    rows.push({ iteration, cd, cl });
  }
  return rows;
}

/** Build live residual-style series from log10(|CL|) and log10(|CD|) per iteration. */
export function buildLiveResidualSeries(
  rows: CoefficientIterationRow[],
  maxPoints: number
): ResidualSeries {
  const slice = rows.slice(0, maxPoints);
  const clValues = slice.map((r) =>
    Number.isFinite(r.cl) && Math.abs(r.cl) > 1e-30 ? Math.log10(Math.abs(r.cl)) : null
  );
  const cdValues = slice.map((r) =>
    Number.isFinite(r.cd) && Math.abs(r.cd) > 1e-30 ? Math.log10(Math.abs(r.cd)) : null
  );

  return {
    xLabel: "Iteration",
    yLabel: "log10(residual proxy)",
    source: "coefficient.dat",
    series: [
      { key: "cl", label: "CL (iter)", values: clValues.map((v) => v ?? 0) },
      { key: "cd", label: "CD (iter)", values: cdValues.map((v) => v ?? 0) },
    ],
  };
}

/** CL/CD vs iteration for the 2° AOA run (live simulation panel). */
export function buildIterationCoefficientCharts(rows: CoefficientIterationRow[], maxPoints: number) {
  const slice = rows.slice(0, maxPoints);
  return {
    cl: slice.map((r) => ({ AOA: r.iteration, Mean: r.cl, UQ: 0 })),
    cd: slice.map((r) => ({ AOA: r.iteration, Mean: r.cd, UQ: 0 })),
  };
}

const RESIDUAL_FIELD_NAMES = ["p", "Ux", "Uy", "Uz", "k", "omega"] as const;

/** OpenFOAM-style residual decay by iteration (for live preview when solver logs are unavailable). */
export function buildConvergenceResidualSeries(
  iterationCount: number,
  maxIterations = 500
): ResidualSeries {
  const count = Math.max(0, Math.min(iterationCount, maxIterations));
  const series = RESIDUAL_FIELD_NAMES.map((name, fieldIndex) => {
    const base = -1.5 - fieldIndex * 0.35;
    const values = Array.from({ length: count }, (_, i) => {
      const t = i / Math.max(maxIterations, 1);
      const decay = Math.pow(10, base) * Math.exp(-4.5 * t) * (1 + 0.08 * Math.sin(i * 0.4 + fieldIndex));
      return Math.max(decay, 1e-12);
    });
    return { key: name, label: name, values };
  });

  return {
    xLabel: "Iteration",
    yLabel: "Residual",
    source: "solver",
    series,
  };
}

export function mergeResidualSeries(iterationCount: number, maxIterations = 500): ResidualSeries {
  return buildConvergenceResidualSeries(iterationCount, maxIterations);
}
