import { DEMO_ASSETS, SIMULATION_TIMINGS } from "./sstDemoConfig";
import {
  buildConvergenceResidualSeries,
  buildIterationCoefficientCharts,
  mergeResidualSeries,
  parseCoefficientDat,
  type CoefficientIterationRow,
} from "./parseCoefficientDat";
export type ChartRow = { AOA: number; Mean: number; UQ: number };
export type ChartBundle = { cl: ChartRow[]; cd: ChartRow[] };

export type SimulationFlowApi = {
  setSimulationSteps: (
    updater: (steps: import("./sstDemoConfig").SimulationStep[]) => import("./sstDemoConfig").SimulationStep[]
  ) => void;
  loadFoamZip: (file: File) => Promise<void>;
  setViewerWireframe: (on: boolean) => void;
  setViewerPressureMode: (on: boolean) => void;
  setThinking: (on: boolean) => void;
  setShowLiveCharts: (on: boolean) => void;
  updateLiveAnalysis: (payload: {
    charts?: ChartBundle;
    residuals?: ReturnType<typeof buildConvergenceResidualSeries>;
    summary?: string;
    finalCharts?: ChartBundle;
  }) => void;
  loadFinalCharts: () => Promise<ChartBundle>;
  tryRunBackendPipeline: (prompt: string, zipFile: File) => Promise<boolean>;
  fetchCoefficientRows: () => Promise<CoefficientIterationRow[]>;
};

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const setStepStatus = (
  api: SimulationFlowApi,
  id: import("./sstDemoConfig").SimulationStepId,
  status: import("./sstDemoConfig").SimulationStepStatus
) => {
  api.setSimulationSteps((steps) =>
    steps.map((s) => (s.id === id ? { ...s, status } : s))
  );
};

export async function fetchCoefficientRows(): Promise<CoefficientIterationRow[]> {
  try {
    const res = await fetch(DEMO_ASSETS.coefficientDatUrl, { cache: "no-store" });
    if (!res.ok) throw new Error("coefficient dat missing");
    const rows = parseCoefficientDat(await res.text());
    if (rows.length) return rows;
  } catch {
    /* synthetic fallback */
  }
  return Array.from({ length: 40 }, (_, i) => ({
    iteration: i + 1,
    cd: 0.02 + i * 0.0015 + Math.sin(i * 0.2) * 0.003,
    cl: 0.35 + i * 0.008 + Math.cos(i * 0.15) * 0.02,
  }));
}

/** Steps 4–8: mesh → live iteration charts → complete → pressure → final AOA charts (manual graph nav). */
export async function runSimulationFlow(
  api: SimulationFlowApi,
  prompt: string,
  zipFile: File
): Promise<void> {
  api.setThinking(true);
  api.setShowLiveCharts(false);
  api.setViewerPressureMode(false);

  setStepStatus(api, "mesh", "active");
  api.setViewerWireframe(true);
  await sleep(SIMULATION_TIMINGS.meshGeneratingMs);
  setStepStatus(api, "mesh", "done");

  await api.loadFoamZip(zipFile);
  api.setViewerWireframe(false);

  setStepStatus(api, "simulation", "active");
  api.setShowLiveCharts(true);
  api.updateLiveAnalysis({
    charts: { cl: [], cd: [] },
    residuals: buildConvergenceResidualSeries(0),
  });

  const coeffRows = await api.fetchCoefficientRows();
  const maxIter = coeffRows.length;
  const started = Date.now();
  let idx = 0;

  while (idx < coeffRows.length && Date.now() - started < SIMULATION_TIMINGS.simulationMinMs) {
    idx += 1;
    const slice = coeffRows.slice(0, idx);
    api.updateLiveAnalysis({
      charts: buildIterationCoefficientCharts(slice, idx),
      residuals: mergeResidualSeries(idx, maxIter),
    });
    await sleep(SIMULATION_TIMINGS.simulationTickMs);
  }

  setStepStatus(api, "simulation", "done");
  setStepStatus(api, "complete", "active");
  await sleep(SIMULATION_TIMINGS.completeBannerMs);
  setStepStatus(api, "complete", "done");

  const finalCharts = await api.loadFinalCharts();
  api.updateLiveAnalysis({
    finalCharts,
    summary:
      "SST simulation complete. Pressure field is shown on the airfoil. Use Next to open CL and CD vs angle of attack, then residuals.",
  });

  api.setShowLiveCharts(false);
  api.setViewerPressureMode(true);
  api.setThinking(false);
}
