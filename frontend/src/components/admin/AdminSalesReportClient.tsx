"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AdminSalesReportDTO } from "@alamine/shared";
import { getAdminSalesReport } from "@/lib/services/admin.service";
import { formatPrice } from "@/lib/format";

interface AdminSalesReportClientProps {
  initialReport: AdminSalesReportDTO;
}

export function AdminSalesReportClient({
  initialReport,
}: AdminSalesReportClientProps) {
  const [report, setReport] = useState<AdminSalesReportDTO>(initialReport);
  const [loading, setLoading] = useState(false);

  async function handleYearChange(year: number) {
    setLoading(true);
    try {
      const next = await getAdminSalesReport(year);
      setReport(next);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
            Rapports
          </span>
          <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
            Ventes par période
          </h1>
        </div>

        <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-bronze">
          <span>Année</span>
          <select
            value={report.year}
            disabled={loading}
            onChange={(e) => void handleYearChange(Number(e.target.value))}
            className="h-11 border border-hairline bg-surface px-4 text-sm text-ink cursor-pointer"
          >
            {report.availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* 4 KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="border border-hairline bg-surface p-5">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
            Chiffre d&apos;affaires ({report.year})
          </span>
          <p className="mt-2 font-sans text-2xl font-semibold tracking-tight tabular-nums text-ink">
            {formatPrice(report.kpis.totalRevenue, report.currency, report.locale)}
          </p>
        </article>
        <article className="border border-hairline bg-surface p-5">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
            Commandes validées
          </span>
          <p className="mt-2 font-sans text-2xl font-semibold tracking-tight tabular-nums text-ink">
            {report.kpis.totalOrders}
          </p>
        </article>
        <article className="border border-hairline bg-surface p-5">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
            Panier moyen
          </span>
          <p className="mt-2 font-sans text-2xl font-semibold tracking-tight tabular-nums text-bronze">
            {formatPrice(report.kpis.averageBasket, report.currency, report.locale)}
          </p>
        </article>
        <article className="border border-hairline bg-surface p-5">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-muted">
            Commandes livrées
          </span>
          <p className="mt-2 font-sans text-2xl font-semibold tracking-tight tabular-nums text-success">
            {report.kpis.deliveredOrders}
          </p>
        </article>
      </div>

      {/* Recharts BarChart */}
      <section className="border border-hairline bg-surface p-6">
        <h2 className="font-serif text-2xl font-medium text-ink">
          Évolution mensuelle du chiffre d&apos;affaires ({report.currency})
        </h2>
        <div className="mt-6 h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={report.monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E9DFD1" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: "#6B5744", fontSize: 12 }}
                axisLine={{ stroke: "#E9DFD1" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#6B5744", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value: number) => [
                  formatPrice(value, report.currency, report.locale),
                  "Chiffre d'affaires",
                ]}
                contentStyle={{
                  backgroundColor: "#FFFBF4",
                  borderColor: "#D99A35",
                  borderRadius: 0,
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="revenue" fill="#D99A35" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Monthly Table */}
      <section className="border border-hairline bg-surface overflow-x-auto">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-hairline bg-cream text-xs uppercase tracking-[0.08em] text-ink-muted">
            <tr>
              <th className="px-4 py-3.5 text-start font-semibold">Mois</th>
              <th className="px-4 py-3.5 text-center font-semibold">Commandes</th>
              <th className="px-4 py-3.5 text-center font-semibold">Articles vendus</th>
              <th className="px-4 py-3.5 text-end font-semibold">Panier moyen</th>
              <th className="px-4 py-3.5 text-end font-semibold">Chiffre d&apos;affaires</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {report.monthly.map((m) => (
              <tr key={m.month} className="hover:bg-cream/35">
                <td className="px-4 py-3 font-medium text-ink">
                  {m.label} {report.year}
                </td>
                <td className="px-4 py-3 text-center tabular-nums">{m.ordersCount}</td>
                <td className="px-4 py-3 text-center tabular-nums">{m.itemsSold}</td>
                <td className="px-4 py-3 text-end tabular-nums text-ink-body">
                  {formatPrice(m.averageBasket, report.currency, report.locale)}
                </td>
                <td className="px-4 py-3 text-end font-semibold tabular-nums text-ink">
                  {formatPrice(m.revenue, report.currency, report.locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
