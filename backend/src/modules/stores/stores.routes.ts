import { Router } from "express";
import type { StoreDTO } from "@alamine/shared";
import { prisma } from "../../config/prisma";

export const storesRouter = Router();

storesRouter.get("/", async (_req, res, next) => {
  try {
    const stores = await prisma.store.findMany({
      where: { isActive: true },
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
