import { Router } from "express";
import { createUnits, deleteunit, getAllUnits, getSingleeunit, updateUnit } from "../controller/units.controller.ts";
import { authenticateAdmin } from "../middleware/auth.middleware.ts";

const router = Router();

router.get("/units", getAllUnits);
router.post("/units", authenticateAdmin, createUnits);
router.delete("/units/:id", authenticateAdmin, deleteunit);
router.get("/units/:id", getSingleeunit);
router.patch("/units/:id", authenticateAdmin, updateUnit);

export const UnitsRoutes = router;
