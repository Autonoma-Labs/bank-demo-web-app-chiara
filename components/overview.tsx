"use client"

import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts"

const data = [
  { name: "Jan", total: 12500, income: 18500 },
  { name: "Feb", total: 15200, income: 22000 },
  { name: "Mar", total: 18900, income: 24500 },
  { name: "Apr", total: 22400, income: 28000 },
  { name: "May", total: 19800, income: 26000 },
  { name: "Jun", total: 23100, income: 29500 },
]

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-popover p-3 border border-border rounded-lg shadow-lg">
        <p className="text-sm font-semibold text-foreground mb-2">{payload[0].payload.name}</p>
        <p className="text-xs text-muted-foreground">
          Expenses: <span className="font-semibold text-destructive">${payload[0].value.toLocaleString()}</span>
        </p>
        <p className="text-xs text-muted-foreground">
          Income: <span className="font-semibold text-chart-2">${payload[1].value.toLocaleString()}</span>
        </p>
      </div>
    )
  }
  return null
}

export function Overview() {
  return (
    <ResponsiveContainer width="100%" height={350}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#222222" />
        <XAxis
          dataKey="name"
          stroke="#888888"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tick={{ fill: "#888888" }}
        />
        <YAxis
          stroke="#888888"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tick={{ fill: "#888888" }}
          tickFormatter={(value) => `$${value / 1000}k`}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(194, 232, 18, 0.06)" }} />
        <Bar
          dataKey="total"
          fill="#FF3333"
          radius={[0, 0, 0, 0]}
          className="opacity-80"
        />
        <Bar
          dataKey="income"
          fill="#00CC66"
          radius={[0, 0, 0, 0]}
          className="opacity-80"
        />
      </BarChart>
    </ResponsiveContainer>
  )
}

