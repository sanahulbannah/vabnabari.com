import { Router } from "express";
import { authenticateAdmin } from "../middleware/auth.middleware.ts";

import {
  getWebsiteContent,
  createWebsiteContent,
  updateWebsiteContent,
  deleteWebsiteContent,
} from "../controller/website-content.controller.ts";

const router = Router();

router.get("/website-content", getWebsiteContent);

router.post("/website-content", authenticateAdmin, createWebsiteContent);

router.patch("/website-content/:id", authenticateAdmin, updateWebsiteContent);

router.delete("/website-content/:id", authenticateAdmin, deleteWebsiteContent);

export const WebsiteContentRoutes = router;