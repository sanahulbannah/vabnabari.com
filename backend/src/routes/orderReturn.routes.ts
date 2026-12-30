

import { Router } from "express";
import {
    createOrderReturn,
    getAllOrderReturns,
    approveOrderReturn,
    rejectOrderReturn,
    receiveOrderReturn,
    completeOrderReturn,
} from "../controller/return.request.controller.ts";
import { authenticateAdmin } from "../middleware/auth.middleware.ts";

const router = Router();

router.post("/order-returns", authenticateAdmin, createOrderReturn);
router.get("/order-returns", authenticateAdmin, getAllOrderReturns);

router.patch("/order-returns/:id/approve", authenticateAdmin, approveOrderReturn);
router.patch("/order-returns/:id/reject", authenticateAdmin, rejectOrderReturn);
router.patch("/order-returns/:id/receive", authenticateAdmin, receiveOrderReturn);
router.patch("/order-returns/:id/complete", authenticateAdmin, completeOrderReturn);

export const orderReturnRoutes = router;