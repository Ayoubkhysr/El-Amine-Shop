export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPED"
  | "DELIVERED"
  | "RETURNED"
  | "CANCELLED";

export type DiscountType = "PERCENTAGE" | "FIXED";

export type UserRole = "ADMIN";

export type AttributeType = "COLOR" | "MATERIAL" | "AGE" | "OCCASION" | "TAG";

export type PackStockMode = "DERIVED" | "DEDICATED";

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface CategorySummaryDTO {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
  children?: CategorySummaryDTO[];
}

export interface ProductImageDTO {
  id: string;
  url: string;
  altText: string;
  sortOrder: number;
}

export interface ProductVariantDTO {
  id: string;
  sku: string;
  label: string;
  color: string | null;
  colorHex: string | null;
  size: string | null;
  priceOverride: number | null;
  effectivePrice: number;
  stock: number;
  inStock: boolean;
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface ProductAttributeDTO {
  id: string;
  type: AttributeType;
  value: string;
  slug: string;
}

export interface PackItemDTO {
  id: string;
  quantity: number;
  componentProduct: {
    id: string;
    name: string;
    slug: string;
    sku: string;
    price: number;
    imageUrl: string | null;
    availableStock: number;
  };
  componentVariant: {
    id: string;
    label: string;
    color: string | null;
    size: string | null;
    stock: number;
  } | null;
}

export interface ActiveOfferDTO {
  id: string;
  title: string;
  discountType: DiscountType;
  discountValue: number;
  expiresAt: string;
}

export interface ProductDTO {
  id: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  effectivePrice: number;
  originalPrice: number | null;
  isOnPromo: boolean;
  discountPercent: number | null;
  activeOffer: ActiveOfferDTO | null;
  stock: number;
  availableStock: number;
  lowStockThreshold: number;
  inStock: boolean;
  isActive: boolean;
  isFeatured: boolean;
  isPack: boolean;
  packStockMode: PackStockMode;
  packItemsValue: number | null;
  salesCount: number;
  category: {
    id: string;
    name: string;
    slug: string;
    parent: {
      id: string;
      name: string;
      slug: string;
    } | null;
  };
  images: ProductImageDTO[];
  variants: ProductVariantDTO[];
  attributes: ProductAttributeDTO[];
  packItems: PackItemDTO[];
  createdAt: string;
}

export interface ProductSuggestionDTO {
  id: string;
  name: string;
  slug: string;
  effectivePrice: number;
  originalPrice: number | null;
  imageUrl: string | null;
  categoryName: string;
  inStock: boolean;
  isPack: boolean;
}

export interface AttributeFacetDTO {
  type: AttributeType;
  value: string;
  slug: string;
  count: number;
}

export interface BannerDTO {
  id: string;
  title: string;
  subtitle: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface ReviewDTO {
  id: string;
  authorName: string;
  authorLocation: string | null;
  rating: number;
  comment: string;
  productId: string | null;
  productName: string | null;
  isVisible: boolean;
  createdAt: string;
}

export interface StoreDTO {
  id: string;
  name: string;
  address: string;
  city: string;
  phone: string | null;
  openingHours: string | null;
  latitude: number;
  longitude: number;
  rawLocationInput: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface DeliveryZoneDTO {
  id: string;
  name: string;
  governorates: string[];
  fee: number;
  freeShippingThreshold: number | null;
  estimatedDays: string;
  isActive: boolean;
}

export interface PaymentMethodConfig {
  code: string;
  label: string;
  description: string;
  enabled: boolean;
}

export interface AboutPillar {
  title: string;
  description: string;
}

export interface AboutConfig {
  heroTitle: string;
  heroSubtitle: string;
  storyTitle: string;
  storyParagraphs: string[];
  craftsmanshipQuote: string;
  imageUrl: string;
  pillars: AboutPillar[];
}

export interface PromoBannerConfig {
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaUrl: string;
  imageUrl: string;
  enabled: boolean;
}

export interface SocialLinksConfig {
  instagram?: string;
  facebook?: string;
  tiktok?: string;
}

export interface PublicSiteSettingsDTO {
  shopName: string;
  tagline: string;
  email: string;
  phone: string;
  whatsapp: string | null;
  address: string;
  socialLinks: SocialLinksConfig;
  currency: string;
  locale: string;
  freeShippingThreshold: number;
  defaultShippingFee: number;
  announcementBarEnabled: boolean;
  announcementBarText: string;
  paymentMethods: PaymentMethodConfig[];
  aboutConfig: AboutConfig;
  promoBannerConfig: PromoBannerConfig;
  deliveryZones: DeliveryZoneDTO[];
}

export interface StaticPageDTO {
  id: string;
  slug: string;
  title: string;
  content: string;
  seoDescription: string | null;
  isPublished: boolean;
  updatedAt: string;
}

export interface AdminUserDTO {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface CartItem {
  productId: string;
  variantId?: string | null;
  variantLabel?: string | null;
  slug: string;
  name: string;
  sku: string;
  price: number;
  originalPrice: number | null;
  imageUrl: string | null;
  quantity: number;
  maxStock: number;
  isPack?: boolean;
}

export interface HomePayloadDTO {
  banners: BannerDTO[];
  categories: CategorySummaryDTO[];
  bestSellers: ProductDTO[];
  reviews: ReviewDTO[];
  settings: PublicSiteSettingsDTO;
}

export interface CatalogResponseDTO extends PaginatedResult<ProductDTO> {
  facets: {
    colors: AttributeFacetDTO[];
    materials: AttributeFacetDTO[];
    ages: AttributeFacetDTO[];
    occasions: AttributeFacetDTO[];
    priceRange: { min: number; max: number };
  };
}

export interface ProductDetailDTO {
  product: ProductDTO;
  relatedProducts: ProductDTO[];
  reviews: ReviewDTO[];
}

export interface CheckoutLineInput {
  productId: string;
  variantId?: string | null;
  quantity: number;
}

export interface PromoValidationRequest {
  code: string;
  items: CheckoutLineInput[];
  governorate?: string;
}

export interface PromoValidationResponseDTO {
  code: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  total: number;
  freeShippingApplied: boolean;
}

export interface CreateOrderRequest {
  items: CheckoutLineInput[];
  promoCode?: string | null;
  paymentMethod: string;
  shippingName: string;
  shippingPhone: string;
  shippingEmail?: string | null;
  shippingAddress: string;
  shippingCity: string;
  shippingGovernorate: string;
  notes?: string | null;
}

export interface OrderItemDTO {
  id: string;
  productId: string | null;
  variantId: string | null;
  productName: string;
  productSku: string;
  variantLabel: string | null;
  productImage: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderConfirmationDTO {
  id: string;
  orderNumber: string;
  receiptToken: string;
  status: OrderStatus;
  paymentMethod: string;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  total: number;
  currency: string;
  promoCodeSnapshot: string | null;
  shippingName: string;
  shippingPhone: string;
  shippingEmail: string | null;
  shippingAddress: string;
  shippingCity: string;
  shippingGovernorate: string;
  estimatedDays: string | null;
  notes: string | null;
  items: OrderItemDTO[];
  createdAt: string;
}

export interface AdminDashboardDTO {
  kpis: {
    totalRevenue: number;
    revenueLast30Days: number;
    totalOrders: number;
    pendingOrders: number;
    lowStockCount: number;
    outOfStockCount: number;
    newCustomersLast30Days: number;
    totalCustomers: number;
  };
  currency: string;
  locale: string;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    status: OrderStatus;
    total: number;
    itemCount: number;
    createdAt: string;
  }>;
  stockAlerts: Array<{
    id: string;
    name: string;
    slug: string;
    sku: string;
    categoryName: string;
    availableStock: number;
    lowStockThreshold: number;
    isPack: boolean;
    imageUrl: string | null;
  }>;
}

export interface UploadedImageDTO {
  url: string;
  width: number;
  height: number;
  size: number;
}

export interface AdminOrderDTO {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: string;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  total: number;
  currency: string;
  promoCodeSnapshot: string | null;
  shippingName: string;
  shippingPhone: string;
  shippingEmail: string | null;
  shippingAddress: string;
  shippingCity: string;
  shippingGovernorate: string;
  notes: string | null;
  customerId: string;
  items: OrderItemDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrdersListDTO extends PaginatedResult<AdminOrderDTO> {
  counts: {
    all: number;
    pending: number;
    shipped: number;
    returns: number;
  };
}

export interface AdminCustomerDTO {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  address: string;
  city: string;
  governorate: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  createdAt: string;
}

export interface AdminPromoCodeDTO {
  id: string;
  code: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number | null;
  maxUses: number | null;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface AdminCategoryOfferDTO {
  id: string;
  title: string;
  categoryId: string;
  categoryName: string;
  discountType: DiscountType;
  discountValue: number;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
  createdAt: string;
}

export interface SalesReportMonthDTO {
  month: number;
  label: string;
  revenue: number;
  ordersCount: number;
  itemsSold: number;
  averageBasket: number;
}

export interface AdminSalesReportDTO {
  year: number;
  availableYears: number[];
  currency: string;
  locale: string;
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    averageBasket: number;
    deliveredOrders: number;
  };
  monthly: SalesReportMonthDTO[];
}

export interface TopProductReportItemDTO {
  productId: string | null;
  name: string;
  sku: string;
  unitsSold: number;
  revenue: number;
  sharePercent: number;
}

export interface AdminTopProductsReportDTO {
  currency: string;
  locale: string;
  totalRevenue: number;
  totalUnits: number;
  items: TopProductReportItemDTO[];
}

export interface ParsedLocationDTO {
  latitude: number;
  longitude: number;
  source: "coordinates" | "plus_code" | "google_maps_url";
}




