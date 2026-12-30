import { Router } from "express";
import { createProduct, deleteProduct, getAllProducts, getSingleProduct, updateProduct } from "../controller/products.controller.ts";
import { authenticateAdmin } from "../middleware/auth.middleware.ts";

const router = Router();

router.post("/products", authenticateAdmin, createProduct);
router.get("/products", getAllProducts);
router.get("/products/:id", getSingleProduct);
router.patch("/products/:id", authenticateAdmin, updateProduct);
router.put("/products/:id", authenticateAdmin, updateProduct);
router.delete("/products/:id", authenticateAdmin, deleteProduct);

export const productsRoutes = router;
