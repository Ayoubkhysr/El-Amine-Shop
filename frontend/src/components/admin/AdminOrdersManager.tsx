"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  FileDown,
  MapPin,
  Phone,
  Printer,
  Search,
} from "lucide-react";
import type { AdminOrdersListDTO, OrderStatus } from "@alamine/shared";
import {
  getAdminOrders,
  getDeliveryNotePdfUrl,
  updateAdminOrderStatus,
} from "@/lib/services/admin.service";
import { formatDate, formatPrice } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { useAdminToast } from "./AdminToast";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: Array<{
  value: OrderStatus;
  label: string;
  variant: "warning" | "gold" | "cream" | "success" | "danger" | "outline";
}> = [
  { value: "PENDING", label: "En attente", variant: "warning" },
  { value: "CONFIRMED", label: "Confirmée", variant: "gold" },
  { value: "SHIPPED", label: "Expédiée", variant: "cream" },
  { value: "DELIVERED", label: "Livrée", variant: "success" },
  { value: "RETURNED", label: "Retournée / Remboursée", variant: "danger" },
  { value: "CANCELLED", label: "Annulée", variant: "outline" },
];

interface AdminOrdersManagerProps {
  initialData: AdminOrdersListDTO;
  activeStatut: string;
  locale: string;
}

export function AdminOrdersManager({
  initialData,
  activeStatut,
  locale,
}: AdminOrdersManagerProps) {
  const { notify } = useAdminToast();
  const [data, setData] = useState<AdminOrdersListDTO>(initialData);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(
    initialData.items[0]?.id ?? null
  );
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    setData(initialData);
    setExpandedId(initialData.items[0]?.id ?? null);
  }, [initialData, activeStatut]);

  const reload = useCallback(
    async (querySearch?: string) => {
      setLoading(true);
      try {
        const res = await getAdminOrders({
          statut: activeStatut || "all",
          search: (querySearch ?? search).trim() || undefined,
          limit: 30,
        });
        setData(res);
      } catch {
        notify("Impossible de charger les commandes.", "error");
      } finally {
        setLoading(false);
      }
    },
    [activeStatut, search, notify]
  );

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (!mounted) {
      setMounted(true);
      return;
    }
    const timer = window.setTimeout(() => void reload(), 250);
    return () => window.clearTimeout(timer);
  }, [mounted, search, reload]);

  async function handleStatusChange(orderId: string, nextStatus: OrderStatus) {
    setUpdatingId(orderId);
    try {
      await updateAdminOrderStatus(orderId, nextStatus);
      notify("Statut de la commande mis à jour.");
      window.dispatchEvent(new Event("alamine:orders-updated"));
      await reload();
    } catch {
      notify("Erreur lors du changement de statut.", "error");
    } finally {
      setUpdatingId(null);
    }
  }

  const pageTitle =
    activeStatut === "en-attente"
      ? "Commandes en attente"
      : activeStatut === "expediees"
        ? "Commandes expédiées"
        : activeStatut === "retours"
          ? "Retours & remboursements"
          : "Toutes les commandes";

  const tabs = [
    { href: "/admin/commandes", key: "", label: `Toutes (${data.counts.all})` },
    {
      href: "/admin/commandes?statut=en-attente",
      key: "en-attente",
      label: `En attente (${data.counts.pending})`,
    },
    {
      href: "/admin/commandes?statut=expediees",
      key: "expediees",
      label: `Expédiées (${data.counts.shipped})`,
    },
    {
      href: "/admin/commandes?statut=retours",
      key: "retours",
      label: `Retours & remboursements (${data.counts.returns})`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
          Commandes
        </span>
        <h1 className="mt-1 font-serif text-4xl font-medium text-ink">{pageTitle}</h1>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "inline-flex min-h-10 items-center border px-4 text-xs font-semibold transition-colors",
              activeStatut === tab.key
                ? "border-ink bg-ink text-cream"
                : "border-hairline bg-surface text-ink hover:border-bronze"
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {/* Search Bar */}
      <div className="border border-hairline bg-surface p-4">
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par n° commande, nom, téléphone, ville..."
            aria-label="Rechercher une commande"
            className="h-11 w-full border border-hairline bg-cream/40 ps-9 pe-3 text-xs text-ink focus:border-bronze focus:bg-surface focus:outline-none"
          />
        </div>
      </div>

      {/* Orders Accordion List */}
      <div className="space-y-3">
        {loading ? (
          <div className="border border-hairline bg-surface p-10 text-center text-xs text-ink-muted">
            Chargement des commandes...
          </div>
        ) : data.items.length === 0 ? (
          <div className="border border-hairline bg-surface p-10 text-center text-sm text-ink-muted">
            Aucune commande trouvée dans cette catégorie.
          </div>
        ) : (
          data.items.map((order) => {
            const isExpanded = expandedId === order.id;
            const statusMeta =
              STATUS_OPTIONS.find((s) => s.value === order.status) ?? STATUS_OPTIONS[0];
            const pdfUrl = getDeliveryNotePdfUrl(order.id);

            return (
              <article key={order.id} className="border border-hairline bg-surface">
                {/* Summary Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedId(isExpanded ? null : order.id)}
                    className="flex items-center gap-3 text-start cursor-pointer min-w-0 flex-1"
                  >
                    <ChevronDown
                      className={cn(
                        "h-4.5 w-4.5 shrink-0 text-bronze transition-transform",
                        isExpanded && "rotate-180"
                      )}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="font-semibold text-ink">
                          {order.orderNumber}
                        </strong>
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-ink-muted">
                        {order.shippingName} • {order.shippingCity} •{" "}
                        {formatDate(order.createdAt, locale)}
                      </p>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-3">
                    <strong className="font-serif text-xl font-semibold tabular-nums text-ink">
                      {formatPrice(order.total, order.currency, locale)}
                    </strong>

                    <select
                      value={order.status}
                      disabled={updatingId === order.id}
                      onChange={(e) =>
                        void handleStatusChange(order.id, e.target.value as OrderStatus)
                      }
                      aria-label={`Statut de la commande ${order.orderNumber}`}
                      className="h-10 border border-hairline bg-cream px-2.5 text-xs font-medium text-ink focus:border-bronze focus:outline-none cursor-pointer"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <a
                      href={pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center gap-1.5 border border-bronze/40 bg-cream px-3 text-xs font-semibold text-bronze hover:bg-gold/25 transition-colors"
                      title="Imprimer le bon de livraison A4 (PDF)"
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Bon A4 (PDF)</span>
                    </a>
                  </div>
                </div>

                {/* Expandable Details Accordion */}
                {isExpanded ? (
                  <div className="border-t border-hairline bg-cream/40 p-5 grid gap-6 lg:grid-cols-12">
                    {/* Items */}
                    <div className="lg:col-span-7 space-y-3">
                      <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-bronze">
                        Articles commandés ({order.items.length})
                      </h3>
                      <ul className="divide-y divide-hairline border border-hairline bg-surface">
                        {order.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-ink">
                                {item.quantity}× {item.productName}
                              </p>
                              <p className="text-ink-muted">
                                Réf. {item.productSku}
                                {item.variantLabel ? ` • ${item.variantLabel}` : ""}
                              </p>
                            </div>
                            <strong className="shrink-0 tabular-nums text-ink">
                              {formatPrice(item.lineTotal, order.currency, locale)}
                            </strong>
                          </li>
                        ))}
                      </ul>

                      <div className="space-y-1 text-xs text-ink-body pt-1">
                        <div className="flex justify-between">
                          <span>Sous-total</span>
                          <span className="tabular-nums">
                            {formatPrice(order.subtotal, order.currency, locale)}
                          </span>
                        </div>
                        {order.discountAmount > 0 ? (
                          <div className="flex justify-between text-success">
                            <span>
                              Remise{" "}
                              {order.promoCodeSnapshot ? `(${order.promoCodeSnapshot})` : ""}
                            </span>
                            <span className="tabular-nums">
                              -{formatPrice(order.discountAmount, order.currency, locale)}
                            </span>
                          </div>
                        ) : null}
                        <div className="flex justify-between">
                          <span>Livraison</span>
                          <span className="tabular-nums">
                            {order.shippingCost === 0
                              ? "Offerte"
                              : formatPrice(order.shippingCost, order.currency, locale)}
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-hairline pt-2 font-semibold text-ink">
                          <span>Total ({order.paymentMethod})</span>
                          <span className="tabular-nums">
                            {formatPrice(order.total, order.currency, locale)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Customer & Shipping Info */}
                    <div className="lg:col-span-5 space-y-4">
                      <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-bronze">
                        Client &amp; livraison
                      </h3>
                      <div className="border border-hairline bg-surface p-4 text-xs text-ink-body space-y-2">
                        <p className="font-semibold text-sm text-ink">
                          {order.shippingName}
                        </p>
                        <p className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 text-bronze shrink-0" />
                          <span>
                            {order.shippingAddress}, {order.shippingCity},{" "}
                            {order.shippingGovernorate}
                          </span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Phone className="h-3.5 w-3.5 text-bronze shrink-0" />
                          <span>{order.shippingPhone}</span>
                        </p>
                        {order.shippingEmail ? (
                          <p className="text-ink-muted">{order.shippingEmail}</p>
                        ) : null}
                        {order.notes ? (
                          <div className="mt-3 border-t border-hairline pt-2.5">
                            <span className="font-semibold text-bronze">Note :</span>{" "}
                            <span>{order.notes}</span>
                          </div>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <a
                          href={pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-gold-primary inline-flex min-h-10 items-center gap-2 px-4 text-xs font-semibold"
                        >
                          <FileDown className="h-4 w-4" aria-hidden="true" />
                          <span>Télécharger / Imprimer Bon A4</span>
                        </a>
                        <Link
                          href={`/admin/clients/historique?customerId=${encodeURIComponent(order.customerId)}`}
                          className="inline-flex min-h-10 items-center border border-hairline bg-surface px-3.5 text-xs font-semibold text-ink hover:border-bronze"
                        >
                          Historique client
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
