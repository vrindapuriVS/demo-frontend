import { Area, ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { useMemo, useRef, useEffect, useState } from 'react';

const MAX_RENDER_POINTS = 1200;
const MAX_AXIS_TICKS = 10;
const MAX_MARKER_POINTS = 180;

const sampleRows = <T,>(rows: T[], maxPoints: number): T[] => {
  if (rows.length <= maxPoints) return rows;
  if (maxPoints <= 2) return [rows[0]!, rows[rows.length - 1]!];
  const lastIndex = rows.length - 1;
  const sampled: T[] = [];
  for (let i = 0; i < maxPoints; i += 1) {
    const idx = Math.round((i * lastIndex) / (maxPoints - 1));
    const item = rows[idx]!;
    if (sampled[sampled.length - 1] !== item) {
      sampled.push(item);
    }
  }
  return sampled;
};

const buildTickSample = (values: number[], maxTicks: number): number[] => {
  const unique = Array.from(new Set(values.filter((value) => Number.isFinite(value)))).sort((a, b) => a - b);
  if (unique.length <= maxTicks) return unique;
  return sampleRows(unique, maxTicks);
};

const getDataStats = (points: DataPoint[]) => {
  let aoaMin = Number.POSITIVE_INFINITY;
  let aoaMax = Number.NEGATIVE_INFINITY;
  let meanMin = Number.POSITIVE_INFINITY;
  let meanMax = Number.NEGATIVE_INFINITY;
  let rows = 0;

  for (const point of points) {
    const aoa = point.AOA;
    const mean = point.Mean;
    if (!Number.isFinite(aoa) || !Number.isFinite(mean)) continue;
    rows += 1;
    aoaMin = Math.min(aoaMin, aoa);
    aoaMax = Math.max(aoaMax, aoa);
    meanMin = Math.min(meanMin, mean);
    meanMax = Math.max(meanMax, mean);
  }

  if (!rows) return null;
  return { rows, aoaMin, aoaMax, meanMin, meanMax };
};

const getYRange = (points: DataPoint[]) => {
  let yMin = Number.POSITIVE_INFINITY;
  let yMax = Number.NEGATIVE_INFINITY;

  for (const point of points) {
    const lower = point.Mean - point.UQ;
    const upper = point.Mean + point.UQ;
    if (Number.isFinite(lower)) yMin = Math.min(yMin, lower);
    if (Number.isFinite(upper)) yMax = Math.max(yMax, upper);
  }

  if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) {
    return null;
  }

  return { yMin, yMax };
};

const createCustomYAxisLabel = (labelText: string, color: string) => {
  return (props: any) => {
    const { viewBox } = props;
    if (!viewBox) return null;
    const { x, y, height } = viewBox;
    const labelX = x - 22;
    return (
      <g>
        <text
          x={labelX}
          y={y + height / 2}
          fill={color}
          fontSize="12px"
          fontWeight="600"
          textAnchor="middle"
          dominantBaseline="middle"
          transform={`rotate(-90, ${labelX}, ${y + height / 2})`}
        >
          {labelText}
        </text>
      </g>
    );
  };
};

type DataPoint = {
  AOA: number;
  Mean: number;
  UQ: number;
};

type UQChartProps = {
  data: DataPoint[];
  title: string;
  yLabel: string;
  color: string;
  ciFillColor: string;
  isDashed?: boolean;
  theme?: "default" | "ansys";
  options?: {
    showMean?: boolean;
    showCI?: boolean;
    showMarkers?: boolean;
    gridMode?: "none" | "x" | "both";
    plotStyle?: "line" | "both";
    xAxisLabel?: string;
    yAxisLabel?: string;
    meanLabel?: string;
    ciLabel?: string;
  };
};

export default function UQChart({
  data,
  title,
  yLabel,
  color,
  ciFillColor,
  isDashed = false,
  theme = "default",
  options,
}: UQChartProps) {
  const [chartBodySize, setChartBodySize] = useState({ width: 0, height: 0 });
  const sampledData = useMemo(() => sampleRows(data, MAX_RENDER_POINTS), [data]);
  const chartData = useMemo(() => {
    return sampledData.map(point => ({
      AOA: point.AOA,
      Mean: point.Mean,
      UQ: point.UQ,
      LowerBound: point.Mean - point.UQ,
      UpperBound: point.Mean + point.UQ,
      UpperDelta: point.UQ * 2,
    }));
  }, [sampledData]);

  const dataStats = useMemo(() => {
    return getDataStats(data);
  }, [data]);

  const showMean = options?.showMean ?? true;
  const showCI = (options?.plotStyle ?? "both") === "both" && (options?.showCI ?? true);
  const showMarkers = options?.showMarkers ?? true;
  const gridMode = options?.gridMode ?? "both";
  const xAxisLabel = options?.xAxisLabel ?? "Angle of Attack (AOA)";
  const yAxisLabel = options?.yAxisLabel ?? yLabel;
  const meanLabel = options?.meanLabel ?? "Mean";
  const ciLabel = options?.ciLabel ?? "95% CI";
  const isAnsys = theme === "ansys";
  const axisTextColor = isAnsys ? "#1f2937" : "rgba(255, 255, 255, 0.98)";
  const gridStroke = isAnsys ? "rgba(126, 138, 156, 0.55)" : "rgba(160, 175, 200, 0.9)";
  const tooltipStyle = isAnsys
    ? {
        backgroundColor: "#f4f5f7",
        border: "1px solid #aab2bf",
        borderRadius: "4px",
        color: "#111827",
        fontSize: "12px",
        boxShadow: "0 6px 14px rgba(15, 23, 42, 0.18)",
      }
    : {
        backgroundColor: "#1e1e1e",
        border: "1px solid #2d2d2d",
        borderRadius: "8px",
        color: "#fafafa",
        fontSize: "12px",
      };

  const isDrag = yLabel.includes('Drag');
  const xValues = useMemo(
    () => data.map((point) => point.AOA).filter((value) => Number.isFinite(value)),
    [data]
  );
  const xTicks = useMemo(() => {
    if (!xValues.length) return [] as number[];
    return buildTickSample(xValues, MAX_AXIS_TICKS);
  }, [xValues]);
  const xDomain: [number, number] = xTicks.length
    ? [dataStats?.aoaMin ?? xTicks[0], dataStats?.aoaMax ?? xTicks[xTicks.length - 1]]
    : [0, 1];

  const yRange = useMemo(() => getYRange(data), [data]);
  const yMin = yRange?.yMin ?? (isDrag ? 0 : 0.25);
  const yMax = yRange?.yMax ?? (isDrag ? 0.04 : 1.75);
  const yPadding = Math.max((yMax - yMin) * 0.1, isDrag ? 0.002 : 0.05);
  const yDomain: [number, number] = [yMin - yPadding, yMax + yPadding];
  const yTicks = useMemo(() => {
    if (!yRange) return [] as number[];
    const steps = 5;
    const step = (yDomain[1] - yDomain[0]) / (steps - 1 || 1);
    return Array.from({ length: steps }, (_, idx) => {
      const value = yDomain[0] + step * idx;
      const precision = isDrag ? 3 : 2;
      return Number(value.toFixed(precision));
    });
  }, [yDomain, yRange, isDrag]);

  const chartBodyRef = useRef<HTMLDivElement>(null);
  const CustomLabel = createCustomYAxisLabel(yAxisLabel, axisTextColor);
  const effectiveShowMarkers = showMarkers && chartData.length <= MAX_MARKER_POINTS;

  useEffect(() => {
    if (!chartBodyRef.current || typeof ResizeObserver === 'undefined') return;
    const target = chartBodyRef.current;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const width = Math.floor(entry.contentRect.width);
      const height = Math.floor(entry.contentRect.height);
      setChartBodySize((current) =>
        current.width === width && current.height === height
          ? current
          : { width, height }
      );
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);


  return (
    <div className={`uq-chart-container ${isAnsys ? "uq-chart-container--ansys" : ""}`}>
      <div className="chart-title">{title}</div>
      {dataStats && null}
      <div className="chart-body" ref={chartBodyRef}>
        {chartBodySize.width > 0 && chartBodySize.height > 0 && (
          <ComposedChart
            width={chartBodySize.width}
            height={chartBodySize.height}
            data={chartData}
            margin={isAnsys ? { top: 20, right: 24, left: 54, bottom: 48 } : { top: 24, right: 16, left: 48, bottom: 42 }}
            style={{ background: 'transparent' }}
          >
            <CartesianGrid
              strokeDasharray={isAnsys ? "1 0" : "2 3"}
              stroke={gridStroke}
              vertical={gridMode === "both"}
              horizontal={gridMode === "both" || gridMode === "x"}
            />
            <XAxis
              dataKey="AOA"
              domain={xDomain}
              stroke={axisTextColor}
              tick={{ fill: axisTextColor, fontSize: 12, fontWeight: '600' }}
              label={{ value: xAxisLabel, position: 'bottom', offset: 8, fill: axisTextColor, style: { fontSize: 12, fontWeight: '600' } }}
              ticks={xTicks.length ? xTicks : undefined}
              tickFormatter={(value: number) => value.toString()}
              allowDataOverflow={false}
              tickMargin={4}
              padding={{ left: 0, right: 0 }}
              interval={0}
              allowDecimals={false}
            />
            <YAxis
              domain={yDomain}
              stroke={axisTextColor}
              tick={{ fill: axisTextColor, fontSize: 12, fontWeight: '600' }}
              label={CustomLabel}
              ticks={yTicks.length ? yTicks : undefined}
              tickFormatter={(value: number) => {
                if (isNaN(value) || !isFinite(value)) return '';
                return value.toFixed(isDrag ? 3 : 2);
              }}
              allowDataOverflow={false}
              tickMargin={4}
              width={50}
              padding={{ top: 0, bottom: 0 }}
              interval={0}
              allowDecimals={true}
            />
            <Legend
              wrapperStyle={{ paddingTop: 8, paddingLeft: 6 }}
              iconType="line"
              formatter={(value) => value}
              content={() => (
                <div
                  style={{
                    display: 'flex',
                    gap: 12,
                    color: isAnsys ? '#111827' : '#ffffff',
                    fontSize: 12,
                    fontWeight: '600',
                    flexWrap: 'wrap',
                  }}
                >
                  {showMean && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 20, height: 2, backgroundColor: color, borderStyle: isDashed ? 'dashed' : 'solid', borderWidth: 2, borderColor: color }} />
                      <span>{meanLabel}</span>
                    </div>
                  )}
                  {showCI && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 20, height: 14, backgroundColor: ciFillColor, borderRadius: 2, border: isAnsys ? '1px solid rgba(31, 41, 55, 0.18)' : undefined }} />
                      <span>{ciLabel}</span>
                    </div>
                  )}
                </div>
              )}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              labelStyle={{ color: isAnsys ? '#111827' : '#fafafa', fontSize: '12px', fontWeight: 600 }}
            />
            {showCI && (
              <>
                <Area
                  type="monotone"
                  dataKey="LowerBound"
                  stackId="ci"
                  stroke="none"
                  fill="transparent"
                  isAnimationActive={false}
                  legendType="none"
                />
                <Area
                  type="monotone"
                  dataKey="UpperDelta"
                  stackId="ci"
                  stroke="none"
                  fill={ciFillColor}
                  fillOpacity={isAnsys ? 0.55 : 1}
                  isAnimationActive={false}
                  legendType="none"
                />
              </>
            )}
            {showMean && (
              <Line
                type="monotone"
                dataKey="Mean"
                stroke={color}
                strokeWidth={isAnsys ? 2.1 : 2.5}
                strokeDasharray={isDashed ? "5 5" : "0"}
                dot={effectiveShowMarkers ? { fill: color, r: isAnsys ? 3 : 4, strokeWidth: 2, stroke: isAnsys ? '#f8fafc' : '#ffffff' } : false}
                activeDot={effectiveShowMarkers ? { r: isAnsys ? 4 : 5, strokeWidth: 2, stroke: isAnsys ? '#f8fafc' : '#ffffff' } : false}
                name={meanLabel}
                isAnimationActive={false}
                legendType="line"
              />
            )}
          </ComposedChart>
        )}
      </div>
    </div>
  );
}
