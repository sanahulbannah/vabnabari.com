
import { Router } from "express";
import { updateShipment } from "../controller/shipment.controller.ts";
import { authenticateAdmin } from "../middleware/auth.middleware.ts";

const router = Router();

router.patch("/shipments/:id", authenticateAdmin, updateShipment);

export const ShipmentRoutes = router;