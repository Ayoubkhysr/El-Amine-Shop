"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  ChevronDown,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  Percent,
  Settings,
  ShoppingCart,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { AdminUserDTO } from "@alamine/shared";
import {
  adminLogout,
  getAdminPendingOrdersCount,
  getAdminStockAlertsCount,
} from "@/lib/services/admin.service";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface AdminShellProps {
  user: AdminUserDTO;
  initialPendingOrders: number;
  initialStockAlerts: number;
  children: React.ReactNode;
}

interface SubNavItem {
  label: string;
  href: string;
  pathname: string;
  statut?: string;
  showPendingBadge?: boolean;
  showStockAlertBadge?: boolean;
}

interface AccordionGroup {
  id: string;
  label: string;
  icon: LucideIcon;
  items: SubNavItem[];
}

const ACCORDION_GROUPS: AccordionGroup[] = [
  {
    id: "produits",
    label: "Produits",
    icon: Package,
    items: [
      { label: "Liste des produits", href: "/admin/produits", pathname: "/admin/produits" },
      {
        label: "Ajouter un produit",
        href: "/admin/produits/nouveau",
        pathname: "/admin/produits/nouveau",
      },
      { label: "Catégories", href: "/admin/categories", pathname: "/admin/categories" },
      {
        label: "Stock & alertes de rupture",
        href: "/admin/stock",
        pathname: "/admin/stock",
        showStockAlertBadge: true,
      },
    ],
  },
  {
    id: "commandes",
    label: "Commandes",
    icon: ShoppingCart,
    items: [
      {
        label: "Toutes les commandes",
        href: "/admin/commandes",
        pathname: "/admin/commandes",
        statut: "",
      },
      {
        label: "En attente",
        href: "/admin/commandes?statut=en-attente",
        pathname: "/admin/commandes",
        statut: "en-attente",
        showPendingBadge: true,
      },
      {
        label: "Expédiées",
        href: "/admin/commandes?statut=expediees",
        pathname: "/admin/commandes",
        statut: "expediees",
      },
      {
        label: "Retours & remboursements",
        href: "/admin/commandes?statut=retours",
        pathname: "/admin/commandes",
        statut: "retours",
      },
    ],
  },
  {
    id: "clients",
    label: "Clients",
    icon: Users,
    items: [
      { label: "Liste des clients", href: "/admin/clients", pathname: "/admin/clients" },
      {
        label: "Historique d'achat",
        href: "/admin/clients/historique",
        pathname: "/admin/clients/historique",
      },
    ],
  },
  {
    id: "promotions",
    label: "Promotions",
    icon: Percent,
    items: [
      {
        label: "Codes promo",
        href: "/admin/promotions/codes",
        pathname: "/admin/promotions/codes",
      },
      {
        label: "Offres & réductions",
        href: "/admin/promotions/offres",
        pathname: "/admin/promotions/offres",
      },
    ],
  },
  {
    id: "contenu",
    label: "Contenu",
    icon: FileText,
    items: [
      {
        label: "Bannières / Slider",
        href: "/admin/contenu/bannieres",
        pathname: "/admin/contenu/bannieres",
      },
      {
        label: "Pages statiques",
        href: "/admin/contenu/pages",
        pathname: "/admin/contenu/pages",
      },
      { label: "En-tête", href: "/admin/contenu/entete", pathname: "/admin/contenu/entete" },
    ],
  },
  {
    id: "rapports",
    label: "Rapports",
    icon: BarChart3,
    items: [
      {
        label: "Ventes par période",
        href: "/admin/rapports/ventes",
        pathname: "/admin/rapports/ventes",
      },
      {
        label: "Produits les plus vendus",
        href: "/admin/rapports/produits",
        pathname: "/admin/rapports/produits",
      },
    ],
  },
];

function AdminSidebarNav({
  user,
  pendingOrders,
  stockAlerts,
  onNavigate,
}: {
  user: AdminUserDTO;
  pendingOrders: number;
  stockAlerts: number;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const statutParam = searchParams.get("statut") || "";
  const [loggingOut, setLoggingOut] = useState(false);

  const isSubItemActive = useCallback(
    (item: SubNavItem): boolean => {
      if (item.statut !== undefined) {
        return pathname === item.pathname && statutParam === item.statut;
      }
      return pathname === item.pathname;
    },
    [pathname, statutParam]
  );

  const activeGroupId = useMemo(() => {
    const found = ACCORDION_GROUPS.find((group) =>
      group.items.some((item) => isSubItemActive(item))
    );
    return found?.id ?? null;
  }, [isSubItemActive]);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    activeGroupId ? { [activeGroupId]: true } : {}
  );

  useEffect(() => {
    if (activeGroupId) {
      setOpenGroups((prev) => (prev[activeGroupId] ? prev : { ...prev, [activeGroupId]: true }));
    }
  }, [activeGroupId]);

  function toggleGroup(id: string) {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await adminLogout();
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  }

  const isDashboardActive = pathname === "/admin";
  const isAvisActive = pathname === "/admin/avis";
  const isSettingsActive = pathname === "/admin/parametres";

  return (
    <div className="flex h-full flex-col bg-surface">
      {/* Logo Header */}
      <div className="flex h-18 shrink-0 items-center justify-between border-b border-hairline bg-cream px-5">
        <Link
          href="/admin"
          onClick={onNavigate}
          aria-label="El Amine Shop — Administration"
          className="flex items-center gap-3 focus-visible:rounded-md"
        >
          <Image
            src="/images/logo.png"
            alt="El Amine Shop"
            width={48}
            height={44}
            className="h-10 w-auto object-contain"
          />
          <div className="leading-tight">
            <span className="block font-serif text-xl font-semibold text-ink">
              El Amine
            </span>
            <span className="block text-xs font-medium text-bronze">
              Administration
            </span>
          </div>
        </Link>
      </div>

      {/* Scrollable Navigation Tree */}
      <nav
        aria-label="Navigation administration"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5"
      >
        {/* Top-level: Dashboard */}
        <Link
          href="/admin"
          onClick={onNavigate}
          className={cn(
            "group flex min-h-11 items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors",
            isDashboardActive
              ? "bg-gradient-to-r from-gold to-gold-deep text-ink font-semibold shadow-xs"
              : "text-ink hover:bg-cream hover:text-bronze"
          )}
        >
          <span
            className={cn(
              "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
              isDashboardActive
                ? "border-ink/15 bg-surface/85 text-ink"
                : "border-hairline bg-cream text-bronze group-hover:border-gold-deep/50"
            )}
          >
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="truncate">Dashboard</span>
        </Link>

        {/* Collapsible Accordion Groups */}
        {ACCORDION_GROUPS.map((group) => {
          const Icon = group.icon;
          const isOpen = !!openGroups[group.id];
          const groupHasActive = activeGroupId === group.id;
          const panelId = `admin-nav-group-${group.id}`;

          return (
            <div key={group.id} className="space-y-1">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleGroup(group.id)}
                className={cn(
                  "group flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors cursor-pointer",
                  groupHasActive
                    ? "bg-cream text-bronze font-semibold"
                    : "text-ink hover:bg-cream hover:text-bronze"
                )}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={cn(
                      "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                      groupHasActive
                        ? "border-gold-deep/60 bg-gold/25 text-ink"
                        : "border-hairline bg-cream text-bronze group-hover:border-gold-deep/50"
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="truncate">{group.label}</span>
                </span>

                <span className="flex items-center gap-1.5 shrink-0">
                  {group.id === "produits" && !isOpen && stockAlerts > 0 ? (
                    <span
                      aria-label={`${stockAlerts} produits en alerte de stock`}
                      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-xs font-bold tabular-nums text-surface"
                    >
                      {stockAlerts}
                    </span>
                  ) : null}
                  {group.id === "commandes" && !isOpen && pendingOrders > 0 ? (
                    <span
                      aria-label={`${pendingOrders} commandes en attente`}
                      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-xs font-bold tabular-nums text-surface"
                    >
                      {pendingOrders}
                    </span>
                  ) : null}
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 text-ink-muted transition-transform duration-200",
                      isOpen && "rotate-180 text-bronze"
                    )}
                    aria-hidden="true"
                  />
                </span>
              </button>

              {isOpen ? (
                <ul
                  id={panelId}
                  className="ms-6 space-y-1 border-s border-hairline ps-3.5 py-0.5"
                >
                  {group.items.map((sub) => {
                    const active = isSubItemActive(sub);
                    return (
                      <li key={sub.href}>
                        <Link
                          href={sub.href}
                          onClick={onNavigate}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex min-h-10 items-center justify-between gap-2 rounded-full px-3.5 py-2 text-xs transition-colors",
                            active
                              ? "bg-gradient-to-r from-gold to-gold-deep text-ink font-semibold shadow-xs"
                              : "font-medium text-ink-body hover:bg-cream hover:text-bronze"
                          )}
                        >
                          <span className="truncate">{sub.label}</span>
                          {sub.showStockAlertBadge && stockAlerts > 0 ? (
                            <span
                              aria-label={`${stockAlerts} produits en alerte de stock`}
                              className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-danger px-1.5 text-xs font-bold tabular-nums text-surface"
                            >
                              {stockAlerts}
                            </span>
                          ) : null}
                          {sub.showPendingBadge && pendingOrders > 0 ? (
                            <span
                              aria-label={`${pendingOrders} en attente`}
                              className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-danger px-1.5 text-xs font-bold tabular-nums text-surface"
                            >
                              {pendingOrders}
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          );
        })}

        {/* Top-level: Avis */}
        <Link
          href="/admin/avis"
          onClick={onNavigate}
          aria-current={isAvisActive ? "page" : undefined}
          className={cn(
            "group flex min-h-11 items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors",
            isAvisActive
              ? "bg-gradient-to-r from-gold to-gold-deep text-ink font-semibold shadow-xs"
              : "text-ink hover:bg-cream hover:text-bronze"
          )}
        >
          <span
            className={cn(
              "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
              isAvisActive
                ? "border-ink/15 bg-surface/85 text-ink"
                : "border-hairline bg-cream text-bronze group-hover:border-gold-deep/50"
            )}
          >
            <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="truncate">Avis</span>
        </Link>

        {/* Bottom Top-level: Paramètres & points de vente */}
        <div className="pt-2 border-t border-hairline">
          <Link
            href="/admin/parametres"
            onClick={onNavigate}
            aria-current={isSettingsActive ? "page" : undefined}
            className={cn(
              "group flex min-h-11 items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors",
              isSettingsActive
                ? "bg-gradient-to-r from-gold to-gold-deep text-ink font-semibold shadow-xs"
                : "text-ink hover:bg-cream hover:text-bronze"
            )}
          >
            <span
              className={cn(
                "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                isSettingsActive
                  ? "border-ink/15 bg-surface/85 text-ink"
                  : "border-hairline bg-cream text-bronze group-hover:border-gold-deep/50"
              )}
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="truncate">Paramètres &amp; points de vente</span>
          </Link>
        </div>
      </nav>

      {/* Footer User & Actions */}
      <div className="shrink-0 border-t border-hairline bg-cream/70 p-4 space-y-3">
        <div className="px-1">
          <p className="truncate text-xs font-semibold text-ink">{user.fullName}</p>
          <p className="truncate text-xs text-ink-muted">{user.email}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-hairline bg-surface px-2.5 text-xs font-semibold text-ink hover:border-bronze hover:text-bronze transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Boutique</span>
          </Link>

          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogout}
            className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-hairline bg-surface px-2.5 text-xs font-semibold text-danger hover:bg-danger-bg transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{loggingOut ? "..." : "Quitter"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminShell({
  user,
  initialPendingOrders,
  initialStockAlerts,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingOrders, setPendingOrders] = useState(initialPendingOrders);
  const [stockAlerts, setStockAlerts] = useState(initialStockAlerts);

  const refreshCounts = useCallback(async () => {
    const [ordersRes, stockRes] = await Promise.allSettled([
      getAdminPendingOrdersCount(),
      getAdminStockAlertsCount(),
    ]);
    if (ordersRes.status === "fulfilled") {
      setPendingOrders(ordersRes.value.pendingCount);
    }
    if (stockRes.status === "fulfilled") {
      setStockAlerts(stockRes.value.alertsCount);
    }
  }, []);

  useEffect(() => {
    void refreshCounts();
  }, [pathname, refreshCounts]);

  useEffect(() => {
    const handler = () => void refreshCounts();
    window.addEventListener("alamine:orders-updated", handler);
    window.addEventListener("alamine:stock-updated", handler);
    return () => {
      window.removeEventListener("alamine:orders-updated", handler);
      window.removeEventListener("alamine:stock-updated", handler);
    };
  }, [refreshCounts]);

  return (
    <div className="flex min-h-screen bg-cream/40">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-72 lg:shrink-0 border-e border-hairline bg-surface sticky top-0 h-screen">
        <Suspense fallback={<div className="h-full w-full bg-surface" />}>
          <AdminSidebarNav
            user={user}
            pendingOrders={pendingOrders}
            stockAlerts={stockAlerts}
          />
        </Suspense>
      </aside>

      {/* Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header (360px+) */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-hairline bg-surface px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Ouvrir le menu d'administration"
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-hairline bg-cream text-ink hover:border-bronze cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/admin" className="flex items-center gap-2">
            <Image
              src="/images/logo.png"
              alt="El Amine Shop"
              width={36}
              height={33}
              className="h-8 w-auto object-contain"
            />
            <span className="font-serif text-xl font-semibold text-ink">
              Administration
            </span>
          </Link>

          <Link
            href="/"
            aria-label="Voir la boutique"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-bronze hover:bg-cream"
          >
            <ExternalLink className="h-4.5 w-4.5" />
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Mobile Navigation Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="start" className="w-[300px] max-w-[85vw] rounded-none p-0">
          <SheetTitle className="sr-only">Menu administration El Amine Shop</SheetTitle>
          <SheetDescription className="sr-only">
            Navigation complète du back-office administration
          </SheetDescription>
          <Suspense fallback={<div className="h-full w-full bg-surface" />}>
            <AdminSidebarNav
              user={user}
              pendingOrders={pendingOrders}
              stockAlerts={stockAlerts}
              onNavigate={() => setMobileOpen(false)}
            />
          </Suspense>
        </SheetContent>
      </Sheet>
    </div>
  );
}
