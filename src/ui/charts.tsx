// Chart wrappers. Colours come from CSS tokens (validated for CVD separation in light and dark),
// marks are thin, one y-axis per chart, legends for ≥2 series, hover tooltips everywhere.
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TornadoBar } from '../engine/analysis';
import type { YearRow } from '../engine/types';
import { omr } from '../lib/format';

export const C = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];
const axis = { stroke: 'var(--muted)', fontSize: 11, tickLine: false } as const;
const tip = { contentStyle: { background: 'var(--panel)', border: '1px solid var(--border-strong)', borderRadius: 6, fontSize: 12, color: 'var(--text)' }, labelStyle: { color: 'var(--text)', fontWeight: 600 }, itemStyle: { color: 'var(--text)' } };
const money = (v: number) => {
  const a = Math.abs(v);
  if (v === 0) return '0';
  if (a >= 1e9) return `${(v / 1e9).toFixed(a >= 1e10 ? 0 : 1)} B`;
  if (a >= 1e6) return `${(v / 1e6).toFixed(a >= 1e7 ? 0 : 1)} M`;
  if (a >= 1e3) return `${(v / 1e3).toFixed(0)} k`;
  return omr(v);
};

/** Small axis-unit caption above a chart, so every value axis says what it measures. */
export function AxisUnit({ children }: { children: string }) {
  return <div className="chart-unit">{children}</div>;
}
const plain = (v: number) => (Math.abs(v) >= 1000 ? money(v) : Number.isInteger(v) ? String(v) : v.toFixed(1));

type CfPoint = { x: string; year: number | null; phase: string; annual: number | null; capex: number; share: number; cumulative: number; cumDisc: number };

/** Cash-flow chart. Capital is drawn year by year over the construction period (S-curve phasing from the
 *  model), the cumulative lines start from zero before the first spend, and both cumulative lines are named:
 *  the solid one is plain cash (payback), the dashed one is discounted at WACC and ends at the NPV. */
export function CashFlowChart({ rows, height = 300, discounted }: { rows: YearRow[]; height?: number; discounted?: boolean }) {
  const build = rows.filter((r) => r.phase === 'construction');
  const totCapex = build.reduce((t, r) => t + Math.abs(r.capex), 0) || 1;
  const start: CfPoint = { x: 'Start', year: null, phase: 'start', annual: null, capex: 0, share: 0, cumulative: 0, cumDisc: 0 };
  const data: CfPoint[] = [
    start,
    ...rows.map((r) => ({
      x: String(r.year),
      year: r.year,
      phase: r.phase,
      annual: discounted ? r.discountedFcff : r.fcffUnlevered,
      capex: Math.abs(r.capex),
      share: r.phase === 'construction' ? Math.abs(r.capex) / totCapex : 0,
      cumulative: r.cumulativeFcff,
      cumDisc: r.cumulativeDiscountedFcff,
    })),
  ];
  const first = build[0] ? String(build[0].year) : undefined;
  const last = build.length ? String(build[build.length - 1].year) : undefined;
  const key = discounted ? 'cumDisc' : 'cumulative';
  const pay = data.find((d, k) => k > 0 && d.phase === 'operation' && d[key] >= 0 && data[k - 1][key] < 0);
  const end = data[data.length - 1];
  const split = build.map((r) => `${Math.round((Math.abs(r.capex) / totCapex) * 100)}%`).join(' / ');
  const lineName = discounted ? 'Cumulative, discounted (ends at NPV)' : 'Cumulative cash, not discounted (payback)';
  const tipBox = ({ active, payload }: { active?: boolean; payload?: { payload: CfPoint }[] }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <div style={{ ...tip.contentStyle, padding: '8px 10px', lineHeight: 1.5 }}>
        <div style={{ fontWeight: 600 }}>{d.year === null ? 'Before construction' : `${d.year} – ${d.phase === 'construction' ? 'construction' : 'operation'}`}</div>
        {d.phase === 'construction' && <div>Capital spent: {omr(d.capex, 0)} OMR ({Math.round(d.share * 100)}% of total)</div>}
        {d.annual !== null && <div>{discounted ? 'Discounted cash flow' : 'Cash flow this year'}: {omr(d.annual, 0)} OMR</div>}
        {!discounted && <div>Cumulative cash: {omr(d.cumulative, 0)} OMR</div>}
        <div>Cumulative discounted: {omr(d.cumDisc, 0)} OMR</div>
      </div>
    );
  };
  return (
    <>
    <AxisUnit>{`${discounted ? 'OMR, discounted to today' : 'OMR (nominal)'}${build.length ? ` · construction ${build[0].year}${build.length > 1 ? `–${build[build.length - 1].year}` : ''}, capital spent ${split} per year` : ''}`}</AxisUnit>
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 26, right: 64, bottom: 0, left: 4 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        {first !== undefined && (
          <ReferenceArea x1={first} x2={last} fill="var(--chart-5)" fillOpacity={0.1} stroke="none" label={{ value: 'Build', position: 'insideTop', fontSize: 11, fill: 'var(--text-2)' }} />
        )}
        <XAxis dataKey="x" {...axis} interval="preserveStartEnd" minTickGap={18} />
        <YAxis {...axis} tickFormatter={money} width={64} />
        <Tooltip content={tipBox} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <ReferenceLine y={0} stroke="var(--border-strong)" />
        {pay && <ReferenceLine x={pay.x} stroke="var(--text-2)" strokeDasharray="3 3" label={{ value: discounted ? 'Discounted payback' : 'Payback', position: 'top', fontSize: 11, fill: 'var(--text-2)' }} />}
        <Bar isAnimationActive={false} dataKey="annual" name={discounted ? 'Discounted annual cash flow' : 'Annual cash flow (red = capital spent)'} maxBarSize={22} radius={[3, 3, 0, 0]} fill={C[0]}>
          {data.map((d, k) => (
            <Cell key={k} fill={(d.annual ?? 0) >= 0 ? C[0] : C[4]} />
          ))}
        </Bar>
        <Line isAnimationActive={false} dataKey={key} name={lineName} stroke={C[1]} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} type="monotone"
          label={(p: { x?: number | string; y?: number | string; index?: number }) => (p.index === data.length - 1 ? <text x={Number(p.x ?? 0) + 6} y={Number(p.y ?? 0) + 4} fontSize={11} fontWeight={600} fill="var(--text)">{money(end[key])}</text> : <g />)} />
        {!discounted && (
          <Line isAnimationActive={false} dataKey="cumDisc" name="Cumulative, discounted at WACC (ends at NPV)" stroke={C[2]} strokeWidth={2} strokeDasharray="6 4" dot={false} activeDot={{ r: 4 }} type="monotone"
            label={(p: { x?: number | string; y?: number | string; index?: number }) => (p.index === data.length - 1 ? <text x={Number(p.x ?? 0) + 6} y={Number(p.y ?? 0) + 4} fontSize={11} fontWeight={600} fill="var(--text)">NPV {money(end.cumDisc)}</text> : <g />)} />
        )}
      </ComposedChart>
    </ResponsiveContainer>
    </>
  );
}

export function HBarChart({ data, height, color = C[0], unit = 'OMR', axisUnit }: { data: { label: string; value: number }[]; height?: number; color?: string; unit?: string; axisUnit?: string }) {
  const long = data.some((d) => d.label.length > 24);
  const h = height ?? Math.max(120, data.length * (long ? 36 : 28) + 30);
  const isMoney = unit === 'OMR' || unit.startsWith('OMR/yr');
  return (
    <>
    <AxisUnit>{axisUnit ?? unit}</AxisUnit>
    <ResponsiveContainer width="100%" height={h}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, bottom: 0, left: 4 }}>
        <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
        <XAxis type="number" {...axis} tickFormatter={isMoney ? money : plain} />
        <YAxis type="category" dataKey="label" {...axis} width={190} interval={0} />
        <Tooltip {...tip} formatter={(v: number) => (isMoney ? `${omr(v, 0)} ${unit}` : `${v.toFixed(2)} ${unit}`)} cursor={{ fill: 'var(--panel-2)' }} />
        <Bar isAnimationActive={false} dataKey="value" fill={color} radius={[0, 3, 3, 0]} maxBarSize={18} />
      </BarChart>
    </ResponsiveContainer>
    </>
  );
}

export function TornadoChart({ base, bars }: { base: number; bars: TornadoBar[] }) {
  const top = bars.slice(0, 10);
  const lo = Math.min(base, ...top.map((b) => Math.min(b.npvLow, b.npvHigh)));
  const hi = Math.max(base, ...top.map((b) => Math.max(b.npvLow, b.npvHigh)));
  const W = 640;
  const L = 190;
  const R = 70;
  const rowH = 26;
  const H = top.length * rowH + 40;
  const x = (v: number) => L + ((v - lo) / (hi - lo || 1)) * (W - L - R);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: 820 }} role="img" aria-label="Tornado chart of NPV sensitivity">
      <line x1={x(base)} x2={x(base)} y1={10} y2={H - 22} stroke="var(--text-2)" strokeDasharray="3 3" />
      <text x={x(base)} y={H - 6} textAnchor="middle" fontSize={11} fill="var(--text-2)">
        Base NPV {omr(base)}
      </text>
      {top.map((b, k) => {
        const y = 14 + k * rowH;
        const segs = [
          { v: b.npvLow, rel: b.low, c: C[4] },
          { v: b.npvHigh, rel: b.high, c: C[0] },
        ];
        return (
          <g key={b.key}>
            <title>{`${b.label}: ${fmtRel(b.low)} → NPV ${omr(b.npvLow)}; ${fmtRel(b.high)} → NPV ${omr(b.npvHigh)}\n${b.basis}`}</title>
            <text x={L - 8} y={y + 13} textAnchor="end" fontSize={11.5} fill="var(--text)">
              {b.label}
            </text>
            {segs.map((s, j) => {
              const a = Math.min(x(base), x(s.v));
              const w = Math.max(1, Math.abs(x(s.v) - x(base)));
              return <rect key={j} x={a} y={y + 2} width={w} height={rowH - 8} rx={3} fill={s.c} opacity={0.9} />;
            })}
            <text x={W - R + 6} y={y + 13} fontSize={10.5} fill="var(--text-2)">
              {omr(b.swing)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
const fmtRel = (r: number) => `${r >= 0 ? '+' : ''}${(r * 100).toFixed(0)}%`;

export function HistogramChart({ bins, height = 240 }: { bins: { x0: number; x1: number; count: number }[]; height?: number }) {
  const data = bins.map((b) => ({ mid: (b.x0 + b.x1) / 2, count: b.count, label: `${omr(b.x0)} … ${omr(b.x1)}` }));
  return (
    <>
    <AxisUnit>Number of simulation runs (vertical) by NPV in OMR (horizontal)</AxisUnit>
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} barCategoryGap={1}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="mid" {...axis} tickFormatter={money} />
        <YAxis {...axis} width={36} />
        <Tooltip {...tip} labelFormatter={(_, p) => (p?.[0]?.payload?.label ? `NPV ${p[0].payload.label}` : '')} formatter={(v: number) => [`${v} runs`, 'Count']} />
        <Bar isAnimationActive={false} dataKey="count" radius={[3, 3, 0, 0]}>
          {data.map((d, k) => (
            <Cell key={k} fill={d.mid >= 0 ? C[0] : C[4]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
    </>
  );
}

export function SpiderChart({ data, series, height = 280 }: { data: Record<string, number>[]; series: { key: string; label: string }[]; height?: number }) {
  return (
    <>
    <AxisUnit>NPV, OMR</AxisUnit>
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 4 }}>
        <CartesianGrid stroke="var(--chart-grid)" />
        <XAxis dataKey="rel" {...axis} tickFormatter={(v) => fmtRel(v)} />
        <YAxis {...axis} tickFormatter={money} width={58} />
        <Tooltip {...tip} labelFormatter={(v) => `Change ${fmtRel(Number(v))}`} formatter={(v: number) => `${omr(v, 0)} OMR`} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <ReferenceLine y={0} stroke="var(--border-strong)" />
        {series.slice(0, 5).map((s, k) => (
          <Line isAnimationActive={false} key={s.key} dataKey={s.key} name={s.label} stroke={C[k]} strokeWidth={2} dot={{ r: 3 }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
    </>
  );
}

export function BreakEvenChart({ data, current, height = 260 }: { data: { util: number; revenue: number; totalCost: number; fixedCost: number }[]; current: number; height?: number }) {
  return (
    <>
    <AxisUnit>OMR per year</AxisUnit>
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 4 }}>
        <CartesianGrid stroke="var(--chart-grid)" />
        <XAxis dataKey="util" {...axis} tickFormatter={(v) => `${v}%`} />
        <YAxis {...axis} tickFormatter={money} width={58} />
        <Tooltip {...tip} labelFormatter={(v) => `Capacity utilisation ${v}%`} formatter={(v: number) => `${omr(v, 0)} OMR/yr`} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <ReferenceLine x={Math.round(current * 20) * 5} stroke="var(--text-2)" strokeDasharray="3 3" label={{ value: 'Plan', fontSize: 11, fill: 'var(--text-2)' }} />
        <Line isAnimationActive={false} dataKey="revenue" name="Revenue" stroke={C[0]} strokeWidth={2} dot={false} />
        <Line isAnimationActive={false} dataKey="totalCost" name="Total cost" stroke={C[1]} strokeWidth={2} dot={false} />
        <Line isAnimationActive={false} dataKey="fixedCost" name="Fixed cost" stroke={C[3]} strokeWidth={2} dot={false} strokeDasharray="5 4" />
      </LineChart>
    </ResponsiveContainer>
    </>
  );
}

export function GroupBarChart({ data, series, height = 260, unit = 'OMR', axisUnit }: { data: Record<string, number | string>[]; series: { key: string; label: string }[]; height?: number; unit?: string; axisUnit?: string }) {
  return (
    <>
    <AxisUnit>{axisUnit ?? unit}</AxisUnit>
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 4 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="name" {...axis} interval={0} />
        <YAxis {...axis} tickFormatter={money} width={58} />
        <Tooltip {...tip} formatter={(v: number) => `${omr(v, 0)} ${unit}`} cursor={{ fill: 'var(--panel-2)' }} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        <ReferenceLine y={0} stroke="var(--border-strong)" />
        {series.map((s, k) => (
          <Bar isAnimationActive={false} key={s.key} dataKey={s.key} name={s.label} fill={C[k]} radius={[3, 3, 0, 0]} maxBarSize={36}>
            {series.length === 1 && data.map((d, j) => <Cell key={j} fill={Number(d[s.key]) < 0 ? C[4] : C[k]} />)}
          </Bar>
        ))}
      </BarChart>
    </ResponsiveContainer>
    </>
  );
}

export function LinesChart({ data, xKey, series, height = 260, yFmt = money, xFmt, axisUnit = 'OMR per year (nominal)' }: { data: Record<string, number>[]; xKey: string; series: { key: string; label: string }[]; height?: number; yFmt?: (v: number) => string; xFmt?: (v: number) => string; axisUnit?: string }) {
  return (
    <>
    <AxisUnit>{axisUnit}</AxisUnit>
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 4 }}>
        <CartesianGrid stroke="var(--chart-grid)" />
        <XAxis dataKey={xKey} {...axis} tickFormatter={xFmt} />
        <YAxis {...axis} tickFormatter={yFmt} width={58} />
        <Tooltip {...tip} formatter={(v: number) => (yFmt === money ? `${omr(v, 0)} OMR` : yFmt(v))} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, k) => (
          <Line isAnimationActive={false} key={s.key} dataKey={s.key} name={s.label} stroke={C[k]} strokeWidth={2} dot={{ r: 3 }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
    </>
  );
}
