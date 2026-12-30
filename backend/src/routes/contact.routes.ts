import { Router, type NextFunction, type Request, type Response } from "express";
import { sendEmailJS } from "../lib/email.ts";
import prisma from "../lib/prisma.ts";

const router = Router();

const contactAttempts = new Map<string, { count: number; resetAt: number }>();

function rateLimitContact(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxRequests = 5;

  const entry = contactAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    contactAttempts.set(key, { count: 1, resetAt: now + windowMs });
    return next();
  }

  if (entry.count >= maxRequests) {
    return res.status(429).json({
      success: false,
      message: "অনেক বেশি বার্তা পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
    });
  }

  entry.count += 1;
  return next();
}

router.post("/contact", rateLimitContact, async (req: Request, res: Response) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
    const subject =
      typeof req.body?.subject === "string" && req.body.subject.trim()
        ? req.body.subject.trim()
        : "সাধারণ জিজ্ঞাসা";
    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";

    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
      return res.status(400).json({
        success: false,
        message: "সঠিক নাম, ইমেইল এবং কমপক্ষে ৫ অক্ষরের বার্তা লিখুন।",
      });
    }

    if (message.length > 3000) {
      return res.status(400).json({
        success: false,
        message: "বার্তাটি সর্বোচ্চ ৩০০০ অক্ষরের হতে পারবে।",
      });
    }

    const setting = await prisma.storeSetting
      .findUnique({ where: { id: "store" }, select: { storeEmail: true } })
      .catch(() => null);

    const toEmail =
      process.env.CONTACT_TO_EMAIL?.trim() ||
      process.env.ADMIN_EMAIL?.trim() ||
      setting?.storeEmail?.trim() ||
      "";

    if (!toEmail) {
      return res.status(500).json({
        success: false,
        message: "রিসিভার ইমেইল কনফিগার করা নেই।",
      });
    }

    await sendEmailJS({
      templateId: process.env.EMAILJS_CONTACT_TEMPLATE_ID || process.env.EMAILJS_TEMPLATE_ID,
      to_email: toEmail,
      to_name: "Vabna Bari Admin",
      subject: `[Contact] ${subject}`,
      from_name: name,
      from_email: email,
      phone: phone || "দেওয়া হয়নি",
      message,
    });

    return res.status(200).json({
      success: true,
      message: "আপনার বার্তা সফলভাবে পাঠানো হয়েছে।",
    });
  } catch (error) {
    console.error("Contact email error:", error);
    return res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "বার্তা পাঠানো যায়নি। আবার চেষ্টা করুন।",
    });
  }
});

export const contactRoutes = router;
