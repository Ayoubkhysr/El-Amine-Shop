import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import sharp from "sharp";
import type { UploadedImageDTO } from "@alamine/shared";
import { env } from "../../config/env";
import { requireAdmin } from "../../middleware/auth";
import { AppError } from "../../middleware/error-handler";

export const adminUploadsRouter = Router();

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(
        new AppError(
          400,
          "INVALID_FILE_TYPE",
          "Format non pris en charge. Utilisez JPG, PNG ou WebP (5 Mo max)."
        )
      );
      return;
    }
    cb(null, true);
  },
});

adminUploadsRouter.post(
  "/",
  requireAdmin,
  upload.single("file"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        throw new AppError(400, "FILE_REQUIRED", "Veuillez sélectionner une image.");
      }

      await fs.mkdir(env.uploadsPath, { recursive: true });

      const filename = `img-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.webp`;
      const outputPath = path.join(env.uploadsPath, filename);

      let info: sharp.OutputInfo;
      try {
        info = await sharp(req.file.buffer)
          .rotate()
          .resize({
            width: 1400,
            height: 1400,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 84 })
          .toFile(outputPath);
      } catch {
        throw new AppError(
          400,
          "INVALID_IMAGE",
          "Le fichier envoyé n'est pas une image valide."
        );
      }

      const dto: UploadedImageDTO = {
        url: `/uploads/${filename}`,
        width: info.width,
        height: info.height,
        size: info.size,
      };

      res.status(201).json({ success: true, data: dto });
    } catch (err) {
      next(err);
    }
  }
);
