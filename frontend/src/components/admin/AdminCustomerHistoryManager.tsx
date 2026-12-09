"use client";

import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import type { AdminCustomerDTO, AdminOrderDTO, OrderStatus } from "@alamine/shared";
import {
  getAdminCustomerHistory,
  getDeliveryNotePdfUrl,
} from "@/lib/services/admin.service";
import { formatDate, formatPrice } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "En attente",
  CONFIRMED: "Confirmée",
  SHIPPED: "Expédiée",
  DELIVERED: "Livrée",
  RETURNED: "Retournée",
  CANCELLED: "Annulée",
};

interface AdminCustomerHistoryManagerProps {
  initialOrders: AdminOrderDTO[];
  customers: AdminCustomerDTO[];
  initialCustomerId: string;
  currency: string;
  locale: string;
}

export function AdminCustomerHistoryManager({
  initialOrders,
  customers,
  initialCustomerId,
  currency,
  locale,
}: AdminCustomerHistoryManagerProps) {
  const [orders, setOrders] = useState<AdminOrderDTO[]>(initialOrders);
  const [customerId, setCustomerId] = useState(initialCustomerId);
  const [period, setPeriod] = useState<"all" | "30d" | "90d" | "year">("all");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!mounted) {
      setMounted(true);
      return;
    }
    let active = true;
    setLoading(true);
    getAdminCustomerHistory({
      customerId: customerId || undefined,
      period,
    })
      .then((res) => {
        if (active) setOrders(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mounted, customerId, period]);

  const totalSpent = orders
    .filter((o) => o.status !== "CANCELLED" && o.status !== "RETURNED")
    .reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
          Clients
        </span>
        <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
          Historique d&apos;achat
        </h1>
      </div>

      {/* Filters */}
      <div className="grid gap-4 border border-hairline bg-surface p-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="hist-customer"
            className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted"
          >
            Client
          </label>
          <select
            id="hist-customer"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="h-11 w-full border border-hairline bg-surface px-3 text-xs text-ink"
          >
            <option value="">Tous les clients</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName} ({c.phone})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="hist-period"
            className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted"
          >
            Période
          </label>
          <select
            id="hist-period"
            value={period}
            onChange={(e) => setPeriod(e.target.value as typeof period)}
            className="h-11 w-full border border-hairline bg-surface px-3 text-xs text-ink"
          >
            <option value="all">Toute la période</option>
            <option value="30d">30 derniers jours</option>
            <option value="90d">90 derniers jours</option>
            <option value="year">12 derniers mois</option>
          </select>
        </div>

        <div className="flex flex-col justify-end border-s border-hairline ps-4">
          <span className="text-xs text-ink-muted">Total achats filtrés</span>
          <strong className="font-serif text-2xl font-semibold tabular-nums text-ink">
            {formatPrice(totalSpent, currency, locale)}
          </strong>
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {loading ? (
          <div className="border border-hairline bg-surface p-8 text-center text-xs text-ink-muted">
            Chargement de l&apos;historique...
          </div>
        ) : orders.length === 0 ? (
          <div className="border border-hairline bg-surface p-8 text-center text-sm text-ink-muted">
            Aucun achat sur cette période.
          </div>
        ) : (
          orders.map((order) => (
            <article key={order.id} className="border border-hairline bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <strong className="text-sm font-semibold text-ink">
                      {order.orderNumber}
                    </strong>
                    <Badge variant="cream">{STATUS_LABELS[order.status]}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {order.shippingName} ({order.shippingPhone}) •{" "}
                    {formatDate(order.createdAt, locale)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <strong className="font-serif text-xl font-semibold tabular-nums text-ink">
                    {formatPrice(order.total, order.currency, locale)}
                  </strong>
                  <a
                    href={getDeliveryNotePdfUrl(order.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 border border-hairline bg-cream px-3 text-xs font-semibold text-bronze hover:border-bronze"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>PDF</span>
                  </a>
                </div>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs text-ink-body">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-2">
                    <span>
                      {item.quantity}× {item.productName}
                      {item.variantLabel ? ` (${item.variantLabel})` : ""}
                    </span>
                    <span className="tabular-nums font-medium text-ink">
                      {formatPrice(item.lineTotal, order.currency, locale)}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
