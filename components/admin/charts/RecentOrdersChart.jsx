"use client";

import { formatPrice, formatPriceShort } from "@/lib/format";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function RecentOrdersChart({ data, currency = "USD" }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#fce7f3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#9d6b82" }}
            tickLine={false}
            axisLine={{ stroke: "#fbcfe8" }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#9d6b82" }}
            tickLine={false}
            axisLine={false}
            width={50}
            tickFormatter={(value) => formatPriceShort(value, currency)}
          />
          <Tooltip
            formatter={(value) => [formatPrice(value, currency), "Order total"]}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #fbcfe8",
              fontSize: 12,
              color: "#831843",
            }}
            labelStyle={{ color: "#9d6b82", fontSize: 11 }}
          />
          <Bar dataKey="total" fill="#db2777" radius={[8, 8, 0, 0]} maxBarSize={48} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}