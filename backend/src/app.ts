import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { healthRouter } from "./modules/health/health.routes";
import { settingsRouter } from "./modules/settings/settings.routes";
import { categoriesRouter } from "./modules/categories/categories.routes";
import { productsRouter } from "./modules/products/products.routes";
import { homeRouter } from "./modules/home/home.routes";
import { storesRouter } from "./modules/stores/stores.routes";
import { pagesRouter } from "./modules/pages/pages.routes";
import { reviewsRouter } from "./modules/reviews/reviews.routes";
import { promosRouter } from "./modules/promos/promos.routes";
import { ordersRouter } from "./modules/orders/orders.routes";
import { authRouter } from "./modules/auth/auth.routes";
import { adminDashboardRouter } from "./modules/dashboard/admin-dashboard.routes";
import { adminUploadsRouter } from "./modules/uploads/admin-uploads.routes";
import { adminProductsRouter } from "./modules/products/admin-products.routes";
import { adminCategoriesRouter } from "./modules/categories/admin-categories.routes";
import { adminOrdersRouter } from "./modules/orders/admin-orders.routes";
import { adminCustomersRouter } from "./modules/customers/admin-customers.routes";
import {
  adminCategoryOffersRouter,
  adminPromoCodesRouter,
} from "./modules/promos/admin-promos.routes";
import { adminReviewsRouter } from "./modules/reviews/admin-reviews.routes";
import { adminCmsRouter, adminSettingsRouter } from "./modules/cms/admin-cms.routes";
import { adminReportsRouter } from "./modules/reports/admin-reports.routes";
import {
  adminDeliveryZonesRouter,
  adminStoresRouter,
} from "./modules/stores/admin-stores.routes";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  app.use(
    cors({
      origin: env.FRONTEND_ORIGIN,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));

  // Serve processed uploaded images (persistent volume in production)
  app.use(
    "/uploads",
    express.static(env.uploadsPath, {
      maxAge: env.isProd ? "30d" : "1h",
      immutable: env.isProd,
    })
  );

  // Public API routes
  app.use("/api/health", healthRouter);
  app.use("/api/home", homeRouter);
  app.use("/api/settings", settingsRouter);
  app.use("/api/categories", categoriesRouter);
  app.use("/api/products", productsRouter);
  app.use("/api/stores", storesRouter);
  app.use("/api/pages", pagesRouter);
  app.use("/api/reviews", reviewsRouter);
  app.use("/api/promos", promosRouter);
  app.use("/api/orders", ordersRouter);

  // Auth & Admin Back-office API routes
  app.use("/api/auth", authRouter);
  app.use("/api/admin/dashboard", adminDashboardRouter);
  app.use("/api/admin/uploads", adminUploadsRouter);
  app.use("/api/admin/products", adminProductsRouter);
  app.use("/api/admin/categories", adminCategoriesRouter);
  app.use("/api/admin/orders", adminOrdersRouter);
  app.use("/api/admin/customers", adminCustomersRouter);
  app.use("/api/admin/promo-codes", adminPromoCodesRouter);
  app.use("/api/admin/category-offers", adminCategoryOffersRouter);
  app.use("/api/admin/reviews", adminReviewsRouter);
  app.use("/api/admin/cms", adminCmsRouter);
  app.use("/api/admin/settings", adminSettingsRouter);
  app.use("/api/admin/reports", adminReportsRouter);
  app.use("/api/admin/stores", adminStoresRouter);
  app.use("/api/admin/delivery-zones", adminDeliveryZonesRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
