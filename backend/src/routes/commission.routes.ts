import { Router } from "express";
import {
  createCommssionRules,
  deleteCommissionRules,
  getAllCommissionRules,
  updateCommissionRules,
} from "../controller/commission.rules.controller.ts";
import {
  getAllCommissions,
  getCommissionById,
  updateCommissionStatus,
} from "../controller/commission.controller.ts";
import { authenticate } from "../middleware/auth.middleware.ts";

const router = Router();


router.post("/commission-rules", authenticate, createCommssionRules);
router.get("/commission-rules", authenticate, getAllCommissionRules);
router.put("/commission-rules/:id", authenticate, updateCommissionRules);
router.delete("/commission-rules/:id", authenticate, deleteCommissionRules);


router.get("/commissions", authenticate, getAllCommissions);
router.get("/commissions/:id", authenticate, getCommissionById);
router.patch("/commissions/:id/status", authenticate, updateCommissionStatus);


// router.post("/commissions/:id/:status", authenticate, updateCommissionStatus);

export const commissionRoutes = router;
