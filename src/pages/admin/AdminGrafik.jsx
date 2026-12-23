import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  })
    .format(value || 0)
    .replace("IDR", "Rp ");

// const chartData = [
//   { name: "Jan", total: 150000 },
//   { name: "Feb", total: 320000 },
//   { name: "Mar", total: 210000 },
//   { name: "Apr", total: 450000 },
// ];

export default function MonthlySalesChart({
  data = [],
  year = new Date().getFullYear(),
}) {
  // Pastikan 12 bulan selalu muncul meskipun bulan tsb penjualannya Rp 0
  const chartData = MONTHS.map((label, idx) => {
    const found = data.find((item) => Number(item.month) === idx + 1);
    return {
      name: label,
      total: Number(found?.total || 0),
    };
  });

  const yearlyTotal = chartData.reduce((sum, item) => sum + item.total, 0);

  return (
    <div className="bg-[#141414] border border-zinc-800 rounded-2xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <div>
          <h3 className="text-white font-semibold text-base">
            Penjualan Bulanan ({year})
          </h3>
          <p className="text-xs text-zinc-500">
            Total pendapatan dari reservasi lunas
          </p>
        </div>
        <span className="text-[#E7B481] font-bold text-lg">
          {formatRupiah(yearlyTotal)}
        </span>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 5, right: 10, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#27272a"
              vertical={false}
            />
            <XAxis
              dataKey="name"
              stroke="#71717a"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#71717a"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              tickFormatter={(v) => {
                if (v === 0) return "0";
                if (v >= 1000000) return `${(v / 1000000).toFixed(1)}jt`;
                if (v >= 1000) return `${Math.round(v / 1000)}rb`;
                return `${v}`;
              }}
            />
            <Tooltip
              cursor={{ fill: "rgba(231, 180, 129, 0.08)" }}
              contentStyle={{
                backgroundColor: "#18181b",
                borderColor: "#3f3f46",
                borderRadius: "10px",
                color: "#fff",
                fontSize: "12px",
              }}
              formatter={(value) => [formatRupiah(value), "Penjualan"]}
            />
            <Bar
              dataKey="total"
              fill="#E7B481"
              radius={[6, 6, 0, 0]}
              maxBarSize={42}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
