/** SST airfoil workflow configuration. */

export const SST_DEMO_PROMPT =
  "Run a SST simulation for the stl file attached from 2 to 17 degrees angle of attack and quantify uncertainty.";

export const DEMO_ASSETS = {
  stlUrl: "/demo/naca0012.stl",
  caseZipUrl: "/demo/airfoil_SST_1.zip",
  coefficientDatUrl: "/demo/coefficient_iteration.dat",
} as const;

export type SimulationCornerLabel =
  | "Generating the mesh"
  | "Running the simulation"
  | "Simulation run complete";

export type SimulationStepId = "mesh" | "simulation" | "complete";

export type SimulationStepStatus = "pending" | "active" | "done";

export type SimulationStep = {
  id: SimulationStepId;
  label: SimulationCornerLabel;
  status: SimulationStepStatus;
};

/** Timings (ms) for the guided simulation flow. */
export const SIMULATION_TIMINGS = {
  meshGeneratingMs: 4000,
  simulationTickMs: 400,
  simulationMinMs: 12000,
  completeBannerMs: 2500,
} as const;

export const initialSimulationSteps = (): SimulationStep[] => [
  { id: "mesh", label: "Generating the mesh", status: "pending" },
  { id: "simulation", label: "Running the simulation", status: "pending" },
  { id: "complete", label: "Simulation run complete", status: "pending" },
];
