
import { Router } from "express";
import {
    createCategory,
    deleteCategory,
    getAllCategories,
    getSingleCategories,
    getCategoryBySlug,
    updateCategory,
} from "../controller/categories.controller.ts";

import { authenticateAdmin } from "../middleware/auth.middleware.ts";

const router = Router();

router.post("/categories", authenticateAdmin, createCategory);
router.get("/categories", getAllCategories);
router.get("/categories/slug/:slug", getCategoryBySlug);
router.get("/categories/:id", getSingleCategories);
router.patch("/categories/:id", authenticateAdmin, updateCategory);
router.delete("/categories/:id", authenticateAdmin, deleteCategory);

export const categoryRoutes = router;
