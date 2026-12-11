"use client";

import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { AdminTopProductsReportDTO } from "@alamine/shared";
import { formatPrice } from "@/lib/format";

const PIE_COLORS = [
  "#D99A35",
  "#8A5A24",
  "#F7AE41",
  "#2B1B0E",
  "#B6833E",
  "#6B5744",
  "#DFC293",
  "#5C3814",
];

interface AdminTopProductsClientProps {
  report: AdminTopProductsReportDTO;
}

export function AdminTopProductsClient({ report }: AdminTopProductsClientProps) {
  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
          Rapports
        </span>
        <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
          Produits les plus vendus
        </h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <article className="border border-hairline bg-surface p-5">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
            Chiffre d&apos;affaires cumulé (articles)
          </span>
          <p className="mt-2 font-sans text-2xl font-semibold tracking-tight tabular-nums text-ink">
            {formatPrice(report.totalRevenue, report.currency, report.locale)}
          </p>
        </article>
        <article className="border border-hairline bg-surface p-5">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
            Unités vendues
          </span>
          <p className="mt-2 font-sans text-2xl font-semibold tracking-tight tabular-nums text-bronze">
            {report.totalUnits}
          </p>
        </article>
      </div>

      {report.items.length === 0 ? (
        <div className="border border-hairline bg-surface p-10 text-center text-sm text-ink-muted">
          Aucune vente enregistrée pour le moment.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Pie Chart */}
          <section className="lg:col-span-5 border border-hairline bg-surface p-6">
            <h2 className="font-serif text-2xl font-medium text-ink">
              Répartition du chiffre d&apos;affaires
            </h2>
            <div className="mt-4 h-[330px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={report.items}
                    dataKey="revenue"
                    nameKey="name"
                    cx="50%"
                    cy="46%"
                    outerRadius={95}
                    innerRadius={48}
                    paddingAngle={2}
                  >
                    {report.items.map((item, idx) => (
                      <Cell
                        key={`${item.sku}-${idx}`}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) =>
                      formatPrice(value, report.currency, report.locale)
                    }
                    contentStyle={{
                      backgroundColor: "#FFFBF4",
                      borderColor: "#D99A35",
                      borderRadius: 0,
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Ranking Table */}
          <section className="lg:col-span-7 border border-hairline bg-surface overflow-x-auto">
            <div className="border-b border-hairline bg-cream px-5 py-4">
              <h2 className="font-serif text-2xl font-medium text-ink">
                Classement des meilleures ventes
              </h2>
            </div>
            <table className="w-full text-start text-sm">
              <thead className="border-b border-hairline bg-cream/50 text-xs uppercase tracking-[0.08em] text-ink-muted">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">#</th>
                  <th className="px-4 py-3 text-start font-semibold">Produit</th>
                  <th className="px-4 py-3 text-center font-semibold">Qté</th>
                  <th className="px-4 py-3 text-end font-semibold">Part CA</th>
                  <th className="px-4 py-3 text-end font-semibold">CA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {report.items.map((item, idx) => (
                  <tr key={`${item.sku}-${idx}`} className="hover:bg-cream/35">
                    <td className="px-4 py-3 font-semibold text-bronze">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{item.name}</p>
                      <p className="text-xs text-ink-muted">{item.sku}</p>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold tabular-nums">
                      {item.unitsSold}
                    </td>
                    <td className="px-4 py-3 text-end text-xs tabular-nums text-ink-muted">
                      {item.sharePercent}%
                    </td>
                    <td className="px-4 py-3 text-end font-semibold tabular-nums text-ink">
                      {formatPrice(item.revenue, report.currency, report.locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  );
}
