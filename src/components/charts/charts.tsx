"use client";

import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, LabelList, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { useReducedMotion } from "motion/react";

export const C = {
  moss: "#A8B59A",
  mossDeep: "#6B7D57",
  cream: "#D9D1C2",
  faint: "#968F7E",
  line: "#26241F",
  gold: "#E6D18A",
  danger: "#F4A4A4",
  signal: "#5EEAD4",
};

const money = (v: number) => (Math.abs(v) >= 1000 ? `$${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : `$${v}`);

function Tip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line-strong bg-surface/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-ink-faint">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-ink">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          <span className="text-ink-soft">{p.name}</span>
          <span className="num ml-auto pl-3 font-medium">${p.value.toLocaleString("en-US")}</span>
        </div>
      ))}
    </div>
  );
}

const axis = { stroke: C.faint, fontSize: 11, tickLine: false, axisLine: false } as const;

export function InOutChart({ data, xKey }: { data: Record<string, number | string>[]; xKey: string }) {
  const reduce = useReducedMotion();
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="gIn" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.moss} stopOpacity={0.35} />
            <stop offset="100%" stopColor={C.moss} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gOut" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.cream} stopOpacity={0.14} />
            <stop offset="100%" stopColor={C.cream} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={C.line} vertical={false} />
        <XAxis dataKey={xKey} {...axis} />
        <YAxis {...axis} tickFormatter={money} width={52} />
        <Tooltip content={<Tip />} cursor={{ stroke: C.line }} />
        <Area name="Ingresos" type="monotone" dataKey="inflow" stroke={C.moss} strokeWidth={2} fill="url(#gIn)" isAnimationActive={!reduce} animationDuration={1100} />
        <Area name="Egresos" type="monotone" dataKey="outflow" stroke={C.cream} strokeWidth={1.5} strokeDasharray="4 4" fill="url(#gOut)" isAnimationActive={!reduce} animationDuration={1300} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function CashProjectionChart({ data, threshold, height = 260 }: { data: { label: string; balance: number; inflow?: number; outflow?: number; projected?: boolean }[]; threshold: number; height?: number }) {
  const reduce = useReducedMotion();
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 26, right: 16, left: -12, bottom: 0 }}>
        <CartesianGrid stroke={C.line} vertical={false} />
        <XAxis dataKey="label" {...axis} />
        <YAxis {...axis} tickFormatter={money} width={52} domain={[0, "auto"]} />
        <Tooltip content={<Tip />} cursor={{ fill: "rgba(168,181,154,0.06)" }} />
        <ReferenceLine y={threshold} stroke={C.danger} strokeDasharray="5 5" label={{ value: `Umbral $${threshold.toLocaleString("en-US")}`, fill: C.danger, fontSize: 10, position: "insideTopRight" }} />
        {data[0]?.inflow !== undefined && (
          <Bar name="Ingresos" dataKey="inflow" fill={C.mossDeep} radius={[4, 4, 0, 0]} barSize={14} isAnimationActive={!reduce} />
        )}
        {data[0]?.outflow !== undefined && (
          <Bar name="Egresos" dataKey="outflow" fill={C.line} stroke="#3E3B34" radius={[4, 4, 0, 0]} barSize={14} isAnimationActive={!reduce} />
        )}
        <Line
          name="Saldo"
          type="monotone"
          dataKey="balance"
          stroke={C.gold}
          strokeWidth={2.5}
          dot={(p: { cx?: number; cy?: number; payload?: { balance: number }; index?: number }) => (
            <circle key={p.index} cx={p.cx} cy={p.cy} r={4} fill={p.payload && p.payload.balance < threshold ? C.danger : C.gold} stroke="#15140F" strokeWidth={2} />
          )}
          isAnimationActive={!reduce}
          animationDuration={1400}
        >
          {/* Valor visible de cada punto del saldo */}
          <LabelList dataKey="balance" position="top" offset={10} formatter={(v: unknown) => money(Number(v))} style={{ fill: C.cream, fontSize: 10, fontFamily: "var(--font-jetbrains)" }} />
        </Line>
      </ComposedChart>
    </ResponsiveContainer>
  );
}

/** Ticks cada 10 % que siempre incluyen 0 y la línea de tolerancia del 10 % */
function deviationTicks(values: number[]) {
  const lo = Math.min(0, Math.floor(Math.min(...values) / 10) * 10);
  const hi = Math.max(10, Math.ceil(Math.max(...values) / 10) * 10);
  const ticks: number[] = [];
  for (let t = lo; t <= hi; t += 10) ticks.push(t);
  return { domain: [lo, hi] as [number, number], ticks };
}

export function DeviationBars({ data }: { data: { category: string; deviation: number }[] }) {
  const reduce = useReducedMotion();
  const { domain, ticks } = deviationTicks(data.map((d) => d.deviation));
  return (
    <ResponsiveContainer width="100%" height={Math.max(180, data.length * 38)}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 44, left: 8, bottom: 0 }}>
        <CartesianGrid stroke={C.line} horizontal={false} />
        <XAxis type="number" {...axis} domain={domain} ticks={ticks} allowDataOverflow={false} tickFormatter={(v) => `${v}%`} />
        <YAxis type="category" dataKey="category" {...axis} width={100} />
        <ReferenceLine x={0} stroke={C.cream} strokeOpacity={0.5} />
        <ReferenceLine x={10} stroke={C.danger} strokeDasharray="4 4" />
        <Tooltip
          cursor={{ fill: "rgba(168,181,154,0.06)" }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <div className="rounded-xl border border-line-strong bg-surface px-3 py-2 text-xs text-ink">
                {String(payload[0].payload.category)}: <b className="num">{Number(payload[0].value).toFixed(1)} %</b>
              </div>
            ) : null
          }
        />
        <Bar dataKey="deviation" radius={4} barSize={16} isAnimationActive={!reduce}>
          {data.map((d) => (
            <Cell key={d.category} fill={d.deviation > 10 ? C.danger : d.deviation > 0 ? C.gold : C.moss} />
          ))}
          <LabelList dataKey="deviation" position="right" formatter={(v: unknown) => `${Number(v) > 0 ? "+" : ""}${Number(v).toFixed(1)}%`} style={{ fill: C.cream, fontSize: 10, fontFamily: "var(--font-jetbrains)" }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
