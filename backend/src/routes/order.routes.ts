import { Router, type NextFunction, type Request, type Response } from "express";
import {
  createOrder,
  deleteOrder,
  getAllOrders,
  getModeratorSummary,
  getOrderById,
  updateOrder,
} from "../controller/order.controller.ts";
import { authenticateAdmin, authenticateUser } from "../middleware/auth.middleware.ts";

const orderAttempts = new Map<string, { count: number; resetAt: number }>();

function rateLimitOrders(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxRequests = 15;

  const entry = orderAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    orderAttempts.set(key, { count: 1, resetAt: now + windowMs });
    return next();
  }

  if (entry.count >= maxRequests) {
    return res.status(429).json({
      success: false,
      message: "অনেক বেশি অর্ডার রিকোয়েস্ট পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
    });
  }

  entry.count += 1;
  return next();
}

const router = Router();

router.post("/orders", rateLimitOrders, createOrder);
router.get("/orders", authenticateAdmin, getAllOrders);
router.get("/orders/:id", getOrderById);
router.patch("/orders/:id", authenticateAdmin, updateOrder);
router.delete("/orders/:id", authenticateAdmin, deleteOrder);
router.get("/moderator/summary", authenticateUser, getModeratorSummary);

export const OrderRoutes = router;