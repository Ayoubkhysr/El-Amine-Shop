import { Router } from "express";
import { z } from "zod";
import type { DeliveryZoneDTO, StoreDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";
import { requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { AppError } from "../../middleware/error-handler";
import { decimalToNumber } from "../../utils/pricing";
import { parseLocationInput } from "./location-parser";

export const adminStoresRouter = Router();
export const adminDeliveryZonesRouter = Router();

adminStoresRouter.use(requireAdmin);
adminDeliveryZonesRouter.use(requireAdmin);

const parseLocationSchema = z.object({
  input: z.string().trim().min(3, "Veuillez saisir des coordonnées, un Plus Code ou un lien Google Maps."),
});

const storeSchema = z.object({
  name: z.string().trim().min(2).max(140),
  address: z.string().trim().min(4).max(250),
  city: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(40).nullable().optional(),
  openingHours: z.string().trim().max(120).nullable().optional(),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  rawLocationInput: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

adminStoresRouter.post(
  "/parse-location",
  validate({ body: parseLocationSchema }),
  async (req, res, next) => {
    try {
      const { input } = req.body as z.infer<typeof parseLocationSchema>;
      const parsed = await parseLocationInput(input);
      if (!parsed) {
        throw new AppError(
          422,
          "LOCATION_UNRESOLVABLE",
          "Impossible d'extraire les coordonnées GPS depuis ce lien ou code. Veuillez coller un lien Google Maps complet, un Plus Code complet (ex. 8F8GR7V9+76) ou saisir manuellement la latitude et la longitude."
        );
      }
      res.json({ success: true, data: parsed });
    } catch (err) {
      next(err);
    }
  }
);

adminStoresRouter.get("/", async (_req, res, next) => {
  try {
    const stores = await prisma.store.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    const data: StoreDTO[] = stores.map((s) => ({
      id: s.id,
      name: s.name,
      address: s.address,
      city: s.city,
      phone: s.phone,
      openingHours: s.openingHours,
      latitude: s.latitude,
      longitude: s.longitude,
      rawLocationInput: s.rawLocationInput,
      isActive: s.isActive,
      sortOrder: s.sortOrder,
    }));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

adminStoresRouter.post("/", validate({ body: storeSchema }), async (req, res, next) => {
  try {
    const b = req.body as z.infer<typeof storeSchema>;
    const created = await prisma.store.create({
      data: {
        name: b.name,
        address: b.address,
        city: b.city,
        phone: b.phone || null,
        openingHours: b.openingHours || null,
        latitude: b.latitude,
        longitude: b.longitude,
        rawLocationInput: b.rawLocationInput || `${b.latitude}, ${b.longitude}`,
        isActive: b.isActive,
        sortOrder: b.sortOrder,
      },
    });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

adminStoresRouter.patch(
  "/:id",
  validate({ body: storeSchema.partial() }),
  async (req, res, next) => {
    try {
      const b = req.body as Partial<z.infer<typeof storeSchema>>;
      const updated = await prisma.store.update({
        where: { id: String(req.params.id) },
        data: {
          ...(b.name !== undefined ? { name: b.name } : {}),
          ...(b.address !== undefined ? { address: b.address } : {}),
          ...(b.city !== undefined ? { city: b.city } : {}),
          ...(b.phone !== undefined ? { phone: b.phone || null } : {}),
          ...(b.openingHours !== undefined ? { openingHours: b.openingHours || null } : {}),
          ...(b.latitude !== undefined ? { latitude: b.latitude } : {}),
          ...(b.longitude !== undefined ? { longitude: b.longitude } : {}),
          ...(b.rawLocationInput !== undefined
            ? { rawLocationInput: b.rawLocationInput || null }
            : {}),
          ...(b.isActive !== undefined ? { isActive: b.isActive } : {}),
          ...(b.sortOrder !== undefined ? { sortOrder: b.sortOrder } : {}),
        },
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

adminStoresRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.store.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

// --- Delivery Zones ---
const deliveryZoneSchema = z.object({
  name: z.string().trim().min(2).max(100),
  governorates: z.array(z.string().trim().min(2)).min(1),
  fee: z.coerce.number().min(0),
  freeShippingThreshold: z.coerce.number().min(0).nullable().optional(),
  estimatedDays: z.string().trim().min(1).max(40).default("24-48h"),
  isActive: z.boolean().default(true),
});

adminDeliveryZonesRouter.get("/", async (_req, res, next) => {
  try {
    const zones = await prisma.deliveryZone.findMany({ orderBy: { fee: "asc" } });
    const data: DeliveryZoneDTO[] = zones.map((z) => ({
      id: z.id,
      name: z.name,
      governorates: z.governorates,
      fee: decimalToNumber(z.fee),
      freeShippingThreshold:
        z.freeShippingThreshold !== null ? decimalToNumber(z.freeShippingThreshold) : null,
      estimatedDays: z.estimatedDays,
      isActive: z.isActive,
    }));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

adminDeliveryZonesRouter.post(
  "/",
  validate({ body: deliveryZoneSchema }),
  async (req, res, next) => {
    try {
      const b = req.body as z.infer<typeof deliveryZoneSchema>;
      const created = await prisma.deliveryZone.create({
        data: {
          name: b.name,
          governorates: b.governorates,
          fee: b.fee,
          freeShippingThreshold: b.freeShippingThreshold ?? null,
          estimatedDays: b.estimatedDays,
          isActive: b.isActive,
        },
      });
      res.status(201).json({ success: true, data: { id: created.id } });
    } catch (err) {
      next(err);
    }
  }
);

adminDeliveryZonesRouter.patch(
  "/:id",
  validate({ body: deliveryZoneSchema.partial() }),
  async (req, res, next) => {
    try {
      const b = req.body as Partial<z.infer<typeof deliveryZoneSchema>>;
      await prisma.deliveryZone.update({
        where: { id: String(req.params.id) },
        data: {
          ...(b.name !== undefined ? { name: b.name } : {}),
          ...(b.governorates !== undefined ? { governorates: b.governorates } : {}),
          ...(b.fee !== undefined ? { fee: b.fee } : {}),
          ...(b.freeShippingThreshold !== undefined
            ? { freeShippingThreshold: b.freeShippingThreshold }
            : {}),
          ...(b.estimatedDays !== undefined ? { estimatedDays: b.estimatedDays } : {}),
          ...(b.isActive !== undefined ? { isActive: b.isActive } : {}),
        },
      });
      res.json({ success: true, data: { updated: true } });
    } catch (err) {
      next(err);
    }
  }
);

adminDeliveryZonesRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.deliveryZone.delete({ where: { id: String(req.params.id) } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});
