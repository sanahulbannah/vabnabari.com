import { Router } from "express";
import { authenticateAdmin } from "../middleware/auth.middleware.ts";
import { getSettings, updateSetting } from "../controller/settings.controller.ts";



const router = Router();

router.get("/setting", getSettings)
router.patch("/setting", authenticateAdmin, updateSetting)

export const SettingRoutes = router