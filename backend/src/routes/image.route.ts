import { Router } from "express";
import { DeleteImage, upload, uploadImage } from "../controller/imageUpload.ts";
import { authenticateAdmin } from "../middleware/auth.middleware.ts";

const router = Router();

router.post("/upload", authenticateAdmin, upload.single("file"), uploadImage);
router.delete("/destroy", authenticateAdmin, DeleteImage);

export const imageRoutes = router;