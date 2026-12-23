import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatEuro } from "@/lib/store/priceHistory";

interface PriceHistoryAreaProps {
  data: { date: string; price: number; fullDate: string }[];
  currency: string;
}

/** Desenho do histórico de preço, num ficheiro à parte por causa do peso da biblioteca de gráficos. */
export default function PriceHistoryArea({
  data,
  currency,
}: PriceHistoryAreaProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="5%"
              stopColor="hsl(var(--primary))"
              stopOpacity={0.2}
            />
            <stop
              offset="95%"
              stopColor="hsl(var(--primary))"
              stopOpacity={0}
            />
          </linearGradient>
        </defs>
        <XAxis
          dataKey="date"
          tick={{ fontSize: 10 }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis hide domain={["auto", "auto"]} />
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const d = payload[0]!.payload;
            return (
              <div className="bg-popover border rounded-lg px-3 py-2 shadow-md text-xs">
                <p className="text-muted-foreground">{d.fullDate}</p>
                <p className="font-bold text-foreground">
                  {formatEuro(d.price, currency)}
                </p>
              </div>
            );
          }}
        />
        <Area
          type="monotone"
          dataKey="price"
          stroke="hsl(var(--primary))"
          strokeWidth={2}
          fill="url(#priceGradient)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
