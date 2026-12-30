
import type { Request, Response } from "express";
import prisma from "../lib/prisma.ts";

export const getWebsiteContent = async (
  req: Request,
  res: Response
) => {
  try {
    const content = await prisma.websiteContent.findMany({
      orderBy: {
        sortOrder: "asc",
      },
    });

    return res.status(200).json({
      success: true,
      data: content,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Website Content আনতে সমস্যা হয়েছে।",
    });
  }
};

const ALLOWED_CONTENT_FIELDS = [
  "type",
  "title",
  "subtitle",
  "content",
  "imageUrl",
  "imagePublicId",
  "buttonText",
  "buttonUrl",
  "phoneNumber",
  "helpCenterUrl",
  "status",
  "enabled",
  "sortOrder",
] as const;

function pickContentData(body: unknown) {
  const input = (body ?? {}) as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  for (const key of ALLOWED_CONTENT_FIELDS) {
    if (input[key] !== undefined) {
      data[key] = input[key];
    }
  }
  return data;
}

export const createWebsiteContent = async (
  req: Request,
  res: Response
) => {
  try {
    const content = await prisma.websiteContent.create({
      data: pickContentData(req.body) as Parameters<typeof prisma.websiteContent.create>[0]["data"],
    });

    return res.status(201).json({
      success: true,
      message: "Content সফলভাবে তৈরি হয়েছে।",
      data: content,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Content তৈরি করা যায়নি।",
    });
  }
};

export const updateWebsiteContent = async (
  req: Request,
  res: Response
) => {
  try {
    const id = String(req.params.id);

    const content = await prisma.websiteContent.update({
      where: { id },
      data: pickContentData(req.body) as Parameters<typeof prisma.websiteContent.update>[0]["data"],
    });

    return res.status(200).json({
      success: true,
      message: "Content সফলভাবে আপডেট হয়েছে।",
      data: content,
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Content আপডেট করা যায়নি।",
    });
  }
};

export const deleteWebsiteContent = async (
  req: Request,
  res: Response
) => {
  try {
    const id = String(req.params.id);

    await prisma.websiteContent.delete({
      where: { id },
    });

    return res.status(200).json({
      success: true,
      message: "Content সফলভাবে মুছে ফেলা হয়েছে।",
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Content মুছে ফেলা যায়নি।",
    });
  }
};
