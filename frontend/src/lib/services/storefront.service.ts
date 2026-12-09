import type {
  CatalogResponseDTO,
  CategorySummaryDTO,
  HomePayloadDTO,
  ProductDetailDTO,
  ProductSuggestionDTO,
  PublicSiteSettingsDTO,
  ReviewDTO,
  StaticPageDTO,
  StoreDTO,
} from "@alamine/shared";
import { apiFetch } from "../api-client";

export interface CategoryDetailDTO extends CategorySummaryDTO {
  parent: { id: string; name: string; slug: string } | null;
}

export interface CatalogQueryParams {
  gamme?: string;
  category?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  promo?: boolean;
  inStock?: boolean;
  color?: string;
  material?: string;
  age?: string;
  occasion?: string;
  tag?: string;
  sort?: "popular" | "newest" | "price_asc" | "price_desc";
  page?: number;
  limit?: number;
}

export async function getPublicSettings(): Promise<PublicSiteSettingsDTO> {
  return apiFetch<PublicSiteSettingsDTO>("/settings/public", { cache: "no-store" });
}

export async function getHomeData(): Promise<HomePayloadDTO> {
  return apiFetch<HomePayloadDTO>("/home", { cache: "no-store" });
}

export async function getCategoriesTree(): Promise<CategorySummaryDTO[]> {
  return apiFetch<CategorySummaryDTO[]>("/categories", { cache: "no-store" });
}

export async function getCategoryBySlug(slug: string): Promise<CategoryDetailDTO> {
  return apiFetch<CategoryDetailDTO>(`/categories/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
}

export async function getCatalogProducts(
  params: CatalogQueryParams = {}
): Promise<CatalogResponseDTO> {
  const sp = new URLSearchParams();
  if (params.gamme) sp.set("gamme", params.gamme);
  if (params.category) sp.set("category", params.category);
  if (params.search) sp.set("search", params.search);
  if (params.minPrice !== undefined) sp.set("minPrice", String(params.minPrice));
  if (params.maxPrice !== undefined) sp.set("maxPrice", String(params.maxPrice));
  if (params.promo) sp.set("promo", "true");
  if (params.inStock) sp.set("inStock", "true");
  if (params.color) sp.set("color", params.color);
  if (params.material) sp.set("material", params.material);
  if (params.age) sp.set("age", params.age);
  if (params.occasion) sp.set("occasion", params.occasion);
  if (params.tag) sp.set("tag", params.tag);
  if (params.sort) sp.set("sort", params.sort);
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));

  const qs = sp.toString();
  return apiFetch<CatalogResponseDTO>(`/products${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  });
}

export async function getProductBySlug(slug: string): Promise<ProductDetailDTO> {
  return apiFetch<ProductDetailDTO>(`/products/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
}

export async function getProductSuggestions(
  query: string,
  signal?: AbortSignal
): Promise<ProductSuggestionDTO[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const params = new URLSearchParams({ q: trimmed });
  return apiFetch<ProductSuggestionDTO[]>(`/products/suggestions?${params.toString()}`, {
    signal,
  });
}

export async function getStores(): Promise<StoreDTO[]> {
  return apiFetch<StoreDTO[]>("/stores", { cache: "no-store" });
}

export async function getStaticPage(slug: string): Promise<StaticPageDTO> {
  return apiFetch<StaticPageDTO>(`/pages/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
}

export async function getReviews(): Promise<ReviewDTO[]> {
  return apiFetch<ReviewDTO[]>("/reviews", { cache: "no-store" });
}

export async function getBackendHealth(): Promise<{
  status: string;
  database: string;
  timestamp: string;
}> {
  return apiFetch("/health", { cache: "no-store" });
}
