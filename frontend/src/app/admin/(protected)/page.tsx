import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  ShoppingBag,
  Users,
} from "lucide-react";
import type { OrderStatus } from "@alamine/shared";
import { getAdminDashboard } from "@/lib/services/admin.service";
import { formatDate, formatPrice } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tableau de bord Admin",
};

const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; variant: "warning" | "cream" | "gold" | "success" | "danger" | "outline" }
> = {
  PENDING: { label: "En attente", variant: "warning" },
  CONFIRMED: { label: "Confirmée", variant: "gold" },
  SHIPPED: { label: "Expédiée", variant: "cream" },
  DELIVERED: { label: "Livrée", variant: "success" },
  RETURNED: { label: "Retournée", variant: "danger" },
  CANCELLED: { label: "Annulée", variant: "outline" },
};

export default async function AdminDashboardPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const dashboard = await getAdminDashboard(cookieHeader);
  const { kpis, currency, locale, recentOrders, stockAlerts } = dashboard;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
            Vue d&apos;ensemble
          </span>
          <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
            Tableau de bord
          </h1>
        </div>

        <Link
          href="/admin/produits"
          className="btn-gold-primary inline-flex min-h-11 items-center justify-center gap-3 px-5 text-xs font-semibold uppercase tracking-[0.1em] self-start sm:self-auto"
        >
          <span>Gérer les produits</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* 4 KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Chiffre d&apos;affaires
            </span>
            <Banknote className="h-5 w-5 text-bronze" aria-hidden="true" />
          </div>
          <p className="mt-3 font-sans text-2xl font-semibold tracking-tight tabular-nums text-ink">
            {formatPrice(kpis.totalRevenue, currency, locale)}
          </p>
          <p className="mt-1.5 text-xs text-ink-muted">
            30 derniers jours :{" "}
            <strong className="text-bronze tabular-nums">
              {formatPrice(kpis.revenueLast30Days, currency, locale)}
            </strong>
          </p>
        </article>

        <article className="border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Commandes
            </span>
            <ShoppingBag className="h-5 w-5 text-bronze" aria-hidden="true" />
          </div>
          <p className="mt-3 font-sans text-2xl font-semibold tracking-tight tabular-nums text-ink">
            {kpis.totalOrders}
          </p>
          <p className="mt-1.5 text-xs text-ink-muted">
            En attente de traitement :{" "}
            <strong className="text-warning tabular-nums">{kpis.pendingOrders}</strong>
          </p>
        </article>

        <article className="border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Stock faible / rupture
            </span>
            <AlertTriangle className="h-5 w-5 text-warning" aria-hidden="true" />
          </div>
          <p className="mt-3 font-sans text-2xl font-semibold tracking-tight tabular-nums text-ink">
            {kpis.lowStockCount}
          </p>
          <p className="mt-1.5 text-xs text-ink-muted">
            Dont en rupture complète :{" "}
            <strong className="text-danger tabular-nums">{kpis.outOfStockCount}</strong>
          </p>
        </article>

        <article className="border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Nouveaux clients (30j)
            </span>
            <Users className="h-5 w-5 text-bronze" aria-hidden="true" />
          </div>
          <p className="mt-3 font-sans text-2xl font-semibold tracking-tight tabular-nums text-ink">
            {kpis.newCustomersLast30Days}
          </p>
          <p className="mt-1.5 text-xs text-ink-muted">
            Base clients totale :{" "}
            <strong className="text-ink tabular-nums">{kpis.totalCustomers}</strong>
          </p>
        </article>
      </div>

      {/* Recent Activity + Stock Alerts */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Orders */}
        <section className="lg:col-span-7 border border-hairline bg-surface">
          <div className="flex items-center justify-between border-b border-hairline bg-cream px-5 py-4">
            <h2 className="font-serif text-2xl font-medium text-ink">
              Activité récente
            </h2>
            <Link
              href="/admin/commandes"
              className="text-xs font-semibold text-bronze hover:underline"
            >
              Voir toutes les commandes
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink-muted">
              Aucune commande enregistrée pour le moment.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="border-b border-hairline bg-cream/50 text-xs uppercase tracking-[0.08em] text-ink-muted">
                  <tr>
                    <th className="px-5 py-3 text-start font-semibold">Commande</th>
                    <th className="px-4 py-3 text-start font-semibold">Client</th>
                    <th className="px-4 py-3 text-start font-semibold">Statut</th>
                    <th className="px-5 py-3 text-end font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {recentOrders.map((order) => {
                    const statusInfo = ORDER_STATUS_META[order.status];
                    return (
                      <tr key={order.id} className="hover:bg-cream/40">
                        <td className="px-5 py-3.5">
                          <span className="font-semibold text-ink">
                            {order.orderNumber}
                          </span>
                          <span className="block text-xs text-ink-muted">
                            {formatDate(order.createdAt, locale)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="text-ink">{order.customerName}</span>
                          <span className="block text-xs text-ink-muted">
                            {order.itemCount}{" "}
                            {order.itemCount > 1 ? "articles" : "article"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                        </td>
                        <td className="px-5 py-3.5 text-end font-semibold tabular-nums text-ink">
                          {formatPrice(order.total, currency, locale)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Stock Alerts */}
        <section className="lg:col-span-5 border border-hairline bg-surface">
          <div className="flex items-center justify-between border-b border-hairline bg-cream px-5 py-4">
            <h2 className="font-serif text-2xl font-medium text-ink">
              Alertes stock
            </h2>
            <Link
              href="/admin/stock"
              className="text-xs font-semibold text-bronze hover:underline"
            >
              Gérer le stock
            </Link>
          </div>

          {stockAlerts.length === 0 ? (
            <div className="p-8 text-center text-sm text-success">
              Tous les produits disposent d&apos;un stock confortable.
            </div>
          ) : (
            <ul className="divide-y divide-hairline">
              {stockAlerts.map((alert) => (
                <li
                  key={alert.id}
                  className="flex items-center gap-3.5 px-5 py-3.5 hover:bg-cream/40"
                >
                  <div className="relative h-12 w-10 shrink-0 overflow-hidden bg-subtle border border-hairline">
                    {alert.imageUrl ? (
                      <Image
                        src={alert.imageUrl}
                        alt={alert.name}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">
                      {alert.name}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {alert.sku} • {alert.categoryName}
                    </p>
                  </div>
                  <Badge variant={alert.availableStock === 0 ? "danger" : "warning"}>
                    {alert.availableStock === 0
                      ? "Rupture"
                      : `${alert.availableStock} restant(s)`}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
