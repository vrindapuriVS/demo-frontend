import { useMemo } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type ChartRow = { AOA: number; Mean: number; UQ: number };

type ResidualData = {
  xLabel?: string;
  yLabel?: string;
  series: Array<{ key: string; label: string; values: number[] }>;
};

type LiveSimulationChartsProps = {
  charts: { cl: ChartRow[]; cd: ChartRow[] };
  residuals: ResidualData | null;
};

const toIterationRows = (series: ChartRow[]) =>
  series.map((row) => ({
    iteration: row.AOA,
    value: row.Mean,
  }));

export default function LiveSimulationCharts({ charts, residuals }: LiveSimulationChartsProps) {
  const clRows = useMemo(() => toIterationRows(charts.cl), [charts.cl]);
  const cdRows = useMemo(() => toIterationRows(charts.cd), [charts.cd]);

  const clLatest = charts.cl[charts.cl.length - 1];
  const cdLatest = charts.cd[charts.cd.length - 1];
  const iteration = clLatest ? Math.round(clLatest.AOA) : cdLatest ? Math.round(cdLatest.AOA) : 0;

  const residualRows = useMemo(() => {
    if (!residuals?.series?.length) return [];
    const maxLen = residuals.series.reduce((best, s) => Math.max(best, s.values.length), 0);
    return Array.from({ length: maxLen }, (_, i) => {
      const row: Record<string, number | null> = { iteration: i + 1 };
      for (const s of residuals.series) {
        const value = s.values[i];
        row[s.key] = Number.isFinite(value) ? value : null;
      }
      return row;
    });
  }, [residuals]);

  const residualSeries = useMemo(
    () =>
      (residuals?.series ?? []).slice(0, 6).map((s, i) => ({
        key: s.key,
        label: s.label,
        color:
          s.key === "p" || s.key === "p_rgh"
            ? "#ef4444"
            : s.key === "Ux"
              ? "#3b82f6"
              : s.key === "Uy"
                ? "#22c55e"
                : s.key === "Uz"
                  ? "#a855f7"
                  : s.key === "k"
                    ? "#f59e0b"
                    : ["#06b6d4", "#ec4899", "#94a3b8"][i % 3],
      })),
    [residuals]
  );

  return (
    <div className="live-simulation-charts">
      <div className="live-simulation-charts__header">
        <span>Live simulation</span>
        {iteration > 0 && <span className="live-simulation-charts__iter">Iteration {iteration}</span>}
      </div>

      <div className="live-simulation-charts__coeffs">
        <div className="live-simulation-charts__stat">
          <span className="live-simulation-charts__stat-label">CL</span>
          <span className="live-simulation-charts__stat-value">
            {clLatest ? clLatest.Mean.toFixed(4) : "—"}
          </span>
        </div>
        <div className="live-simulation-charts__stat">
          <span className="live-simulation-charts__stat-label">CD</span>
          <span className="live-simulation-charts__stat-value">
            {cdLatest ? cdLatest.Mean.toFixed(4) : "—"}
          </span>
        </div>
      </div>

      <div className="live-simulation-charts__mini-grid">
        <div className="live-simulation-charts__mini-chart">
          <div className="live-simulation-charts__mini-title">CL vs iteration</div>
          {clRows.length > 0 ? (
            <ResponsiveContainer width="100%" height={88}>
              <LineChart data={clRows} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="iteration" tick={{ fontSize: 9 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 9 }} stroke="#64748b" width={40} />
                <Tooltip contentStyle={{ fontSize: 10 }} />
                <Line
                  type="monotone"
                  dataKey="value"
                  name="CL"
                  stroke="#3b82f6"
                  dot={false}
                  strokeWidth={1.5}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="live-simulation-charts__placeholder">Waiting…</div>
          )}
        </div>

        <div className="live-simulation-charts__mini-chart">
          <div className="live-simulation-charts__mini-title">CD vs iteration</div>
          {cdRows.length > 0 ? (
            <ResponsiveContainer width="100%" height={88}>
              <LineChart data={cdRows} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="iteration" tick={{ fontSize: 9 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 9 }} stroke="#64748b" width={40} />
                <Tooltip contentStyle={{ fontSize: 10 }} />
                <Line
                  type="monotone"
                  dataKey="value"
                  name="CD"
                  stroke="#ef4444"
                  dot={false}
                  strokeWidth={1.5}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="live-simulation-charts__placeholder">Waiting…</div>
          )}
        </div>
      </div>

      {residualRows.length > 1 && residualSeries.length > 0 && (
        <div className="live-simulation-charts__residual">
          <div className="live-simulation-charts__mini-title">Residuals</div>
          <ResponsiveContainer width="100%" height={120}>
            <LineChart data={residualRows} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="iteration" tick={{ fontSize: 9 }} stroke="#64748b" />
              <YAxis
                tick={{ fontSize: 9 }}
                stroke="#64748b"
                width={44}
                scale="log"
                domain={["auto", "auto"]}
              />
              <Tooltip contentStyle={{ fontSize: 10 }} />
              <Legend wrapperStyle={{ fontSize: 9 }} />
              {residualSeries.map((s) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  dot={false}
                  strokeWidth={1.2}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
