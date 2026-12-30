import { Router } from "express";
import { createStaff, deleteStaff, getAllStaff, updateStaff } from "../controller/staff.controller.ts";
import { FindModaretor } from "../controller/existingStaff.controller.ts";
import { authenticateAdmin } from "../middleware/auth.middleware.ts";


const router = Router()

router.post("/members", authenticateAdmin, createStaff)
router.post("/members/promote", authenticateAdmin, FindModaretor)
router.get("/members", authenticateAdmin, getAllStaff)
router.patch("/members/:id", authenticateAdmin, updateStaff)
router.delete("/members/:id", authenticateAdmin, deleteStaff)


export const staffRoutes = router
