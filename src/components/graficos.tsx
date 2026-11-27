"use client";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";

const eixo = { stroke: "#8b8b98", fontSize: 11, tickLine: false, axisLine: false } as const;
const tooltip = {
  contentStyle: { background: "#1c1c22", border: "1px solid #2a2a33", borderRadius: 8, fontSize: 12 },
  labelStyle: { color: "#f4f4f6", fontWeight: 600 },
  cursor: { fill: "rgb(255 255 255 / 0.04)" },
};

export function GolsPorMes({ dados }: { dados: { mes: string; pro: number; contra: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={dados} barGap={2} margin={{ left: -20, right: 4, top: 8 }}>
        <CartesianGrid vertical={false} stroke="#2a2a33" />
        <XAxis dataKey="mes" {...eixo} />
        <YAxis allowDecimals={false} {...eixo} />
        <Tooltip {...tooltip} />
        <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
        <Bar isAnimationActive={false} dataKey="pro" name="Gols pró" fill="#f7b500" radius={[4, 4, 0, 0]} maxBarSize={22} />
        <Bar isAnimationActive={false} dataKey="contra" name="Gols contra" fill="#e3262b" radius={[4, 4, 0, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CaixaPorMes({ dados }: { dados: { mes: string; entradas: number; saidas: number }[] }) {
  const brl = (v: number) => (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={dados} barGap={2} margin={{ left: 0, right: 4, top: 8 }}>
        <CartesianGrid vertical={false} stroke="#2a2a33" />
        <XAxis dataKey="mes" {...eixo} />
        <YAxis {...eixo} width={56} tickFormatter={(v: number) => `R$${Math.round(v / 100)}`} />
        <Tooltip {...tooltip} formatter={(v, n) => [brl(Number(v)), n]} />
        <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
        <Bar isAnimationActive={false} dataKey="entradas" name="Entradas" fill="#22c55e" radius={[4, 4, 0, 0]} maxBarSize={22} />
        <Bar isAnimationActive={false} dataKey="saidas" name="Saídas" fill="#e3262b" radius={[4, 4, 0, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function EvolucaoAproveitamento({ dados }: { dados: { jogo: string; aproveitamento: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={dados} margin={{ left: -20, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} stroke="#2a2a33" />
        <XAxis dataKey="jogo" {...eixo} interval="preserveStartEnd" />
        <YAxis domain={[0, 100]} unit="%" {...eixo} />
        <Tooltip {...tooltip} formatter={(v) => [`${v}%`, "Aproveitamento"]} />
        <Line isAnimationActive={false} type="monotone" dataKey="aproveitamento" stroke="#f7b500" strokeWidth={2.5} dot={{ r: 2.5, fill: "#f7b500" }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
