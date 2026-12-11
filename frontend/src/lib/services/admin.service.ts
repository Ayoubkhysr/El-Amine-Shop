import type {
  AdminCategoryOfferDTO,
  AdminCustomerDTO,
  AdminDashboardDTO,
  AdminOrderDTO,
  AdminOrdersListDTO,
  AdminPromoCodeDTO,
  AdminSalesReportDTO,
  AdminTopProductsReportDTO,
  AdminUserDTO,
  AttributeType,
  BannerDTO,
  CategorySummaryDTO,
  DeliveryZoneDTO,
  DiscountType,
  OrderStatus,
  PackStockMode,
  PaginatedResult,
  ParsedLocationDTO,
  ProductDTO,
  PublicSiteSettingsDTO,
  ReviewDTO,
  StaticPageDTO,
  StoreDTO,
  UploadedImageDTO,
} from "@alamine/shared";
import { apiFetch } from "../api-client";

function cookieOpts(cookieHeader?: string) {
  return {
    cache: "no-store" as const,
    headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
  };
}

// --- Auth ---
export async function adminLogin(payload: {
  email: string;
  password: string;
}): Promise<AdminUserDTO> {
  return apiFetch<AdminUserDTO>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminLogout(): Promise<{ loggedOut: boolean }> {
  return apiFetch("/auth/logout", { method: "POST" });
}

export async function getAdminMe(cookieHeader?: string): Promise<AdminUserDTO> {
  return apiFetch<AdminUserDTO>("/auth/me", cookieOpts(cookieHeader));
}

// --- Dashboard & Uploads ---
export async function getAdminDashboard(cookieHeader?: string): Promise<AdminDashboardDTO> {
  return apiFetch<AdminDashboardDTO>("/admin/dashboard", cookieOpts(cookieHeader));
}

export async function uploadAdminImage(file: File): Promise<UploadedImageDTO> {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<UploadedImageDTO>("/admin/uploads", {
    method: "POST",
    body: formData,
  });
}

// --- Products ---
export interface AdminProductListParams {
  search?: string;
  gammeId?: string;
  categoryId?: string;
  stockStatus?: "all" | "low" | "out" | "in";
  isPack?: "all" | "true" | "false";
  isActive?: "all" | "true" | "false";
  sort?: "updated_desc" | "name_asc" | "price_asc" | "price_desc" | "stock_asc" | "sales_desc";
  page?: number;
  limit?: number;
}

export interface AdminProductPayload {
  name: string;
  slug?: string;
  sku: string;
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  lowStockThreshold: number;
  isActive: boolean;
  isFeatured: boolean;
  isPack: boolean;
  packStockMode: PackStockMode;
  categoryId: string;
  images: Array<{ url: string; altText: string }>;
  variants: Array<{
    sku: string;
    label: string;
    color?: string | null;
    colorHex?: string | null;
    size?: string | null;
    priceOverride?: number | null;
    stock: number;
    isActive: boolean;
  }>;
  attributes: Array<{ type: AttributeType; value: string }>;
  packItems: Array<{ componentProductId: string; quantity: number }>;
}

export async function getAdminProducts(
  params: AdminProductListParams = {},
  cookieHeader?: string
): Promise<PaginatedResult<ProductDTO>> {
  const sp = new URLSearchParams();
  if (params.search) sp.set("search", params.search);
  if (params.gammeId) sp.set("gammeId", params.gammeId);
  if (params.categoryId) sp.set("categoryId", params.categoryId);
  if (params.stockStatus) sp.set("stockStatus", params.stockStatus);
  if (params.isPack) sp.set("isPack", params.isPack);
  if (params.isActive) sp.set("isActive", params.isActive);
  if (params.sort) sp.set("sort", params.sort);
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  const qs = sp.toString();

  return apiFetch<PaginatedResult<ProductDTO>>(
    `/admin/products${qs ? `?${qs}` : ""}`,
    cookieOpts(cookieHeader)
  );
}

export async function getAdminStockAlertsCount(
  cookieHeader?: string
): Promise<{ alertsCount: number; outOfStockCount: number }> {
  return apiFetch("/admin/products/stock-alerts-count", cookieOpts(cookieHeader));
}

function notifyStockUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("alamine:stock-updated"));
  }
}

export async function createAdminProduct(payload: AdminProductPayload): Promise<ProductDTO> {
  const result = await apiFetch<ProductDTO>("/admin/products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  notifyStockUpdated();
  return result;
}

export async function updateAdminProduct(
  id: string,
  payload: Partial<AdminProductPayload>
): Promise<ProductDTO> {
  const result = await apiFetch<ProductDTO>(`/admin/products/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  notifyStockUpdated();
  return result;
}

export async function deleteAdminProduct(id: string): Promise<{ deleted: boolean }> {
  const result = await apiFetch<{ deleted: boolean }>(
    `/admin/products/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  notifyStockUpdated();
  return result;
}

// --- Categories ---
export interface AdminCategoryPayload {
  name: string;
  slug?: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export async function getAdminCategories(
  cookieHeader?: string
): Promise<CategorySummaryDTO[]> {
  return apiFetch<CategorySummaryDTO[]>("/admin/categories", cookieOpts(cookieHeader));
}

export async function createAdminCategory(
  payload: AdminCategoryPayload
): Promise<CategorySummaryDTO> {
  return apiFetch<CategorySummaryDTO>("/admin/categories", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminCategory(
  id: string,
  payload: Partial<AdminCategoryPayload>
): Promise<CategorySummaryDTO> {
  return apiFetch<CategorySummaryDTO>(`/admin/categories/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminCategory(id: string): Promise<{ deleted: boolean }> {
  return apiFetch(`/admin/categories/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// --- Orders ---
export async function getAdminPendingOrdersCount(
  cookieHeader?: string
): Promise<{ pendingCount: number }> {
  return apiFetch<{ pendingCount: number }>(
    "/admin/orders/pending-count",
    cookieOpts(cookieHeader)
  );
}

export async function getAdminOrders(
  params: { statut?: string; search?: string; page?: number; limit?: number } = {},
  cookieHeader?: string
): Promise<AdminOrdersListDTO> {
  const sp = new URLSearchParams();
  if (params.statut) sp.set("statut", params.statut);
  if (params.search) sp.set("search", params.search);
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  const qs = sp.toString();
  return apiFetch<AdminOrdersListDTO>(
    `/admin/orders${qs ? `?${qs}` : ""}`,
    cookieOpts(cookieHeader)
  );
}

export async function updateAdminOrderStatus(
  id: string,
  status: OrderStatus,
  notes?: string | null
): Promise<AdminOrderDTO> {
  return apiFetch<AdminOrderDTO>(`/admin/orders/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, ...(notes !== undefined ? { notes } : {}) }),
  });
}

export function getDeliveryNotePdfUrl(orderId: string): string {
  const publicBase = process.env.NEXT_PUBLIC_API_URL || "/api";
  return `${publicBase}/admin/orders/${encodeURIComponent(orderId)}/delivery-note`;
}

// --- Customers ---
export async function getAdminCustomers(
  search?: string,
  cookieHeader?: string
): Promise<AdminCustomerDTO[]> {
  const sp = new URLSearchParams();
  if (search) sp.set("search", search);
  const qs = sp.toString();
  return apiFetch<AdminCustomerDTO[]>(
    `/admin/customers${qs ? `?${qs}` : ""}`,
    cookieOpts(cookieHeader)
  );
}

export async function getAdminCustomerHistory(
  params: { customerId?: string; period?: string; search?: string } = {},
  cookieHeader?: string
): Promise<AdminOrderDTO[]> {
  const sp = new URLSearchParams();
  if (params.customerId) sp.set("customerId", params.customerId);
  if (params.period) sp.set("period", params.period);
  if (params.search) sp.set("search", params.search);
  const qs = sp.toString();
  return apiFetch<AdminOrderDTO[]>(
    `/admin/customers/history${qs ? `?${qs}` : ""}`,
    cookieOpts(cookieHeader)
  );
}

// --- Promotions ---
export async function getAdminPromoCodes(
  cookieHeader?: string
): Promise<AdminPromoCodeDTO[]> {
  return apiFetch<AdminPromoCodeDTO[]>("/admin/promo-codes", cookieOpts(cookieHeader));
}

export async function createAdminPromoCode(payload: {
  code: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount?: number | null;
  maxUses?: number | null;
  startsAt?: string | null;
  expiresAt?: string | null;
  isActive: boolean;
}) {
  return apiFetch("/admin/promo-codes", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminPromoCode(
  id: string,
  payload: Record<string, unknown>
) {
  return apiFetch(`/admin/promo-codes/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminPromoCode(id: string) {
  return apiFetch(`/admin/promo-codes/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getAdminCategoryOffers(
  cookieHeader?: string
): Promise<AdminCategoryOfferDTO[]> {
  return apiFetch<AdminCategoryOfferDTO[]>(
    "/admin/category-offers",
    cookieOpts(cookieHeader)
  );
}

export async function createAdminCategoryOffer(payload: {
  title: string;
  categoryId: string;
  discountType: DiscountType;
  discountValue: number;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
}) {
  return apiFetch("/admin/category-offers", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminCategoryOffer(
  id: string,
  payload: Record<string, unknown>
) {
  return apiFetch(`/admin/category-offers/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminCategoryOffer(id: string) {
  return apiFetch(`/admin/category-offers/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// --- Reviews ---
export async function getAdminReviews(cookieHeader?: string): Promise<ReviewDTO[]> {
  return apiFetch<ReviewDTO[]>("/admin/reviews", cookieOpts(cookieHeader));
}

export async function createAdminReview(payload: {
  authorName: string;
  authorLocation?: string | null;
  rating: number;
  comment: string;
  productId?: string | null;
  isVisible: boolean;
}) {
  return apiFetch("/admin/reviews", { method: "POST", body: JSON.stringify(payload) });
}

export async function updateAdminReview(id: string, payload: { isVisible?: boolean }) {
  return apiFetch(`/admin/reviews/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminReview(id: string) {
  return apiFetch(`/admin/reviews/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// --- CMS (Banners, Static Pages, Settings) ---
export async function getAdminBanners(cookieHeader?: string): Promise<BannerDTO[]> {
  return apiFetch<BannerDTO[]>("/admin/cms/banners", cookieOpts(cookieHeader));
}

export async function createAdminBanner(payload: {
  title: string;
  subtitle?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
}) {
  return apiFetch("/admin/cms/banners", { method: "POST", body: JSON.stringify(payload) });
}

export async function updateAdminBanner(
  id: string,
  payload: Record<string, unknown>
) {
  return apiFetch(`/admin/cms/banners/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function reorderAdminBanners(ids: string[]) {
  return apiFetch("/admin/cms/banners/reorder", {
    method: "PATCH",
    body: JSON.stringify({ ids }),
  });
}

export async function deleteAdminBanner(id: string) {
  return apiFetch(`/admin/cms/banners/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function getAdminStaticPages(
  cookieHeader?: string
): Promise<StaticPageDTO[]> {
  return apiFetch<StaticPageDTO[]>("/admin/cms/pages", cookieOpts(cookieHeader));
}

export async function saveAdminStaticPage(
  slug: string,
  payload: {
    title: string;
    content: string;
    seoDescription?: string | null;
    isPublished: boolean;
  }
): Promise<StaticPageDTO> {
  return apiFetch<StaticPageDTO>(`/admin/cms/pages/${encodeURIComponent(slug)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function getAdminSettings(
  cookieHeader?: string
): Promise<PublicSiteSettingsDTO> {
  return apiFetch<PublicSiteSettingsDTO>("/admin/settings", cookieOpts(cookieHeader));
}

export async function updateAdminSettings(payload: Record<string, unknown>) {
  return apiFetch("/admin/settings", { method: "PUT", body: JSON.stringify(payload) });
}

// --- Reports ---
export async function getAdminSalesReport(
  year?: number,
  cookieHeader?: string
): Promise<AdminSalesReportDTO> {
  const qs = year ? `?year=${year}` : "";
  return apiFetch<AdminSalesReportDTO>(
    `/admin/reports/sales${qs}`,
    cookieOpts(cookieHeader)
  );
}

export async function getAdminTopProductsReport(
  cookieHeader?: string
): Promise<AdminTopProductsReportDTO> {
  return apiFetch<AdminTopProductsReportDTO>(
    "/admin/reports/top-products",
    cookieOpts(cookieHeader)
  );
}

// --- Delivery Zones & Stores ---
export async function getAdminDeliveryZones(
  cookieHeader?: string
): Promise<DeliveryZoneDTO[]> {
  return apiFetch<DeliveryZoneDTO[]>("/admin/delivery-zones", cookieOpts(cookieHeader));
}

export async function createAdminDeliveryZone(payload: {
  name: string;
  governorates: string[];
  fee: number;
  freeShippingThreshold?: number | null;
  estimatedDays: string;
  isActive: boolean;
}) {
  return apiFetch("/admin/delivery-zones", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminDeliveryZone(
  id: string,
  payload: Record<string, unknown>
) {
  return apiFetch(`/admin/delivery-zones/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminDeliveryZone(id: string) {
  return apiFetch(`/admin/delivery-zones/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getAdminStores(cookieHeader?: string): Promise<StoreDTO[]> {
  return apiFetch<StoreDTO[]>("/admin/stores", cookieOpts(cookieHeader));
}

export async function parseAdminStoreLocation(input: string): Promise<ParsedLocationDTO> {
  return apiFetch<ParsedLocationDTO>("/admin/stores/parse-location", {
    method: "POST",
    body: JSON.stringify({ input }),
  });
}

export async function createAdminStore(payload: {
  name: string;
  address: string;
  city: string;
  phone?: string | null;
  openingHours?: string | null;
  latitude: number;
  longitude: number;
  rawLocationInput?: string | null;
  isActive: boolean;
  sortOrder: number;
}) {
  return apiFetch("/admin/stores", { method: "POST", body: JSON.stringify(payload) });
}

export async function updateAdminStore(id: string, payload: Record<string, unknown>) {
  return apiFetch(`/admin/stores/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminStore(id: string) {
  return apiFetch(`/admin/stores/${encodeURIComponent(id)}`, { method: "DELETE" });
}
