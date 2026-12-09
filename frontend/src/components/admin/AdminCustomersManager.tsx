"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, History, MapPin, Phone, Search } from "lucide-react";
import type { AdminCustomerDTO } from "@alamine/shared";
import { getAdminCustomers } from "@/lib/services/admin.service";
import { formatDate, formatPrice } from "@/lib/format";

interface AdminCustomersManagerProps {
  initialCustomers: AdminCustomerDTO[];
  currency: string;
  locale: string;
}

export function AdminCustomersManager({
  initialCustomers,
  currency,
  locale,
}: AdminCustomersManagerProps) {
  const [customers, setCustomers] = useState<AdminCustomerDTO[]>(initialCustomers);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!mounted) {
      setMounted(true);
      return;
    }
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const list = await getAdminCustomers(search.trim() || undefined);
        setCustomers(list);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [mounted, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
            Clients
          </span>
          <h1 className="mt-1 font-serif text-4xl font-medium text-ink">
            Liste des clients
          </h1>
        </div>
        <Link
          href="/admin/clients/historique"
          className="inline-flex min-h-11 items-center gap-2 border border-hairline bg-surface px-4 text-xs font-semibold text-ink hover:border-bronze"
        >
          <History className="h-4 w-4 text-bronze" aria-hidden="true" />
          <span>Historique d&apos;achat global</span>
        </Link>
      </div>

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
            placeholder="Rechercher par nom, téléphone, email ou ville..."
            aria-label="Rechercher un client"
            className="h-11 w-full border border-hairline bg-cream/40 ps-9 pe-3 text-xs text-ink focus:border-bronze focus:bg-surface focus:outline-none"
          />
        </div>
      </div>

      <div className="border border-hairline bg-surface overflow-x-auto">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-hairline bg-cream text-xs uppercase tracking-[0.08em] text-ink-muted">
            <tr>
              <th className="px-4 py-3.5 text-start font-semibold">Client</th>
              <th className="px-4 py-3.5 text-start font-semibold">Coordonnées</th>
              <th className="px-4 py-3.5 text-center font-semibold">Commandes</th>
              <th className="px-4 py-3.5 text-end font-semibold">Total dépensé</th>
              <th className="px-4 py-3.5 text-end font-semibold">Historique</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-xs text-ink-muted">
                  Recherche en cours...
                </td>
              </tr>
            ) : customers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-ink-muted">
                  Aucun client trouvé.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.id} className="hover:bg-cream/35">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-ink">{c.fullName}</p>
                    <p className="text-xs text-ink-muted">
                      Inscrit le {formatDate(c.createdAt, locale)}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-ink-body space-y-1">
                    <p className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-bronze shrink-0" />
                      <span>{c.phone}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-bronze shrink-0" />
                      <span>
                        {c.city}, {c.governorate}
                      </span>
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-center font-semibold tabular-nums text-ink">
                    {c.orderCount}
                  </td>
                  <td className="px-4 py-3.5 text-end">
                    <strong className="font-semibold tabular-nums text-ink">
                      {formatPrice(c.totalSpent, currency, locale)}
                    </strong>
                    {c.lastOrderAt ? (
                      <span className="block text-xs text-ink-muted">
                        Dernière : {formatDate(c.lastOrderAt, locale)}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3.5 text-end">
                    <Link
                      href={`/admin/clients/historique?customerId=${encodeURIComponent(c.id)}`}
                      className="inline-flex min-h-9 items-center gap-1.5 border border-hairline bg-cream px-3 text-xs font-semibold text-bronze hover:border-bronze"
                    >
                      <span>Voir achats</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
