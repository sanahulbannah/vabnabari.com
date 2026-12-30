
import { fromNodeHeaders, toNodeHandler } from "better-auth/node";
import { Router, type Express } from "express";
import { auth } from "../lib/auth.ts";
import {

    authenticateUser,
  type AuthRequest,
} from "../middleware/auth.middleware.ts";
import prisma from "../lib/prisma.ts";
// import { authenticateUser } from "../controller/staff.controller.ts";

const router = Router();

export function registerAuthRoutes(app: Express) {
  app.all("/api/auth/*splat", toNodeHandler(auth));
}

// Get logged-in user profile
router.get("/me", authenticateUser, async (req: AuthRequest, res) => {
  try {
    if (!req.authUser) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        id: BigInt(req.authUser.businessUserId),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        createdAt: true,
        status: true,
      },
    });

    const roles = req.authUser.roles;

    return res.status(200).json({
      success: true,
      user: {
        id: user?.id.toString() ?? req.authUser.businessUserId,
        authUserId: req.authUser.id,
        name: user?.name ?? req.authUser.name,
        email: user?.email ?? req.authUser.email,
        phone: user?.phone ?? "",
        address: user?.address ?? "",
        joinedAt: user?.createdAt ?? null,
        status: user?.status ?? false,
        roles,
        isModerator: roles.includes("Moderator"),
        isAdmin: roles.includes("ADMIN"),
      },
    });
  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load profile",
    });
  }
});

// Update logged-in user profile
router.patch("/me", authenticateUser, async (req: AuthRequest, res) => {
  try {
    if (!req.authUser) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const name =
      typeof req.body.name === "string" ? req.body.name.trim() : "";

    const phone =
      typeof req.body.phone === "string" ? req.body.phone.trim() : "";

    const address =
      typeof req.body.address === "string" ? req.body.address.trim() : "";

    if (name.length < 2 || phone.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Name and a valid phone are required",
      });
    }

    const updated = await prisma.user.update({
      where: {
        id: BigInt(req.authUser.businessUserId),
      },
      data: {
        name,
        phone,
        address: address || null,
      },
      select: {
        name: true,
        email: true,
        phone: true,
        address: true,
      },
    });

    await prisma.authUser.update({
      where: {
        id: req.authUser.id,
      },
      data: {
        name,
        phone,
      },
    });

    return res.status(200).json({
      success: true,
      user: updated,
    });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "এই মোবাইল নম্বরটি অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে",
      });
    }

    console.error("Update profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not update profile",
    });
  }
});

// Get logged-in user's own orders
router.get("/me/orders", authenticateUser, async (req: AuthRequest, res) => {
  try {
    if (!req.authUser?.businessUserId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const userId = BigInt(req.authUser.businessUserId);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, phone: true, email: true },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const orFilters: Array<Record<string, unknown>> = [{ customerId: user.id }];
    if (user.phone) orFilters.push({ customerPhone: user.phone });
    if (user.email) orFilters.push({ customerEmail: user.email });

    const orders = await prisma.order.findMany({
      where: { OR: orFilters },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        orderNumber: true,
        grandTotal: true,
        subtotal: true,
        deliveryCharge: true,
        orderStatus: true,
        paymentStatus: true,
        createdAt: true,
        orderItemByOrderId: {
          select: {
            id: true,
            productName: true,
            unitName: true,
            quantity: true,
            totalPrice: true,
          },
        },
        paymentByOrderId: {
          select: {
            paymentMethod: true,
            status: true,
          },
        },
      },
    });

    const serialized = JSON.parse(
      JSON.stringify(orders, (_key, value) =>
        typeof value === "bigint" ? value.toString() : value,
      ),
    );

    return res.status(200).json({
      success: true,
      data: serialized,
    });
  } catch (error) {
    console.error("Get customer orders error:", error);

    return res.status(500).json({
      success: false,
      message: "অর্ডারের তালিকা লোড করা যায়নি",
    });
  }
});

// Change logged-in user password
router.post(
  "/me/password",
  authenticateUser,
  async (req: AuthRequest, res) => {
    try {
      const currentPassword = req.body.currentPassword;
      const newPassword = req.body.newPassword;

      if (
        typeof currentPassword !== "string" ||
        typeof newPassword !== "string" ||
        newPassword.length < 8
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Current password and a new password of at least 8 characters are required",
        });
      }

      await auth.api.changePassword({
        headers: fromNodeHeaders(req.headers),
        body: {
          currentPassword,
          newPassword,
          revokeOtherSessions: false,
        },
      });

      return res.status(200).json({
        success: true,
        message: "Password updated successfully",
      });
    } catch (error) {
      console.error("Change password error:", error);

      return res.status(400).json({
        success: false,
        message: "Could not change password. Check your current password.",
      });
    }
  }
);

export const authRoutes = router;
