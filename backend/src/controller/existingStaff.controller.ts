import type { Request, Response } from "express";
import prisma from "../lib/prisma.ts";




const roleNames = ["Moderator", "Group Leader", "Manager"];
export async function FindModaretor(req: Request, res: Response) {
    try {
        const { phone, referralCode, role } = req.body
        if (!phone) {
            return res.status(404).json({ success: false, message: "Phone Number is Reqruet" })
        }
        const user = await prisma.user.findUnique({
            where: {
                phone: phone.trim(),
            },
            include: {
                userRoleByUserId: {
                    include: {
                        role: true
                    }
                }
            }
        })
        if (!user) {
            return res.status(404).json({ success: false, message: "The use is not found." })
        }
        if (referralCode) {
            const existingCode = await prisma.user.findFirst({
                where: {
                    referralCode: referralCode.trim().toUpperCase(),
                    NOT: {
                        id: user.id,
                    },
                },
            });

            if (existingCode) {
                return res.status(409).json({
                    success: false,
                    message: "Referral code already exists",
                });
            }
        }

        if (referralCode) {
            const existingCode = await prisma.user.findFirst({
                where: {
                    referralCode: referralCode.trim().toUpperCase(),
                    NOT: {
                        id: user.id,
                    },
                },
            });

            if (existingCode) {
                return res.status(409).json({
                    success: false,
                    message: "Referral code already exists",
                });
            }
        }
        if (role && !roleNames.includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid role",
            });
        }
        const updatedUser = await prisma.$transaction(async (tx) => {
            await tx.user.update({
                where: {
                    id: user.id
                },
                data: {
                    ...(referralCode && { referralCode: referralCode.trim().toUpperCase() })
                }
            })
            if (role) {
                const savedRole = await prisma.role.upsert({
                    where: {
                        name: role
                    },
                    update: {},
                    create: { name: role }
                })

                await tx.userRole.deleteMany({
                    where: {
                        userId: user.id,
                        role: {
                            name: { in: roleNames },
                        },
                    },
                });
                await tx.userRole.create({
                    data: {
                        userId: user.id,
                        roleId: savedRole.id,
                    },
                });
            }
            return tx.user.findUnique({
                where: { id: user.id },
                include: {
                    userRoleByUserId: {
                        include: { role: true },
                    },
                },
            });
        })
        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }
        const roleModel = updatedUser.userRoleByUserId.find((item) =>
            roleNames.includes(item.role.name)
        )?.role.name;
        return res.status(200).json({
            success: true,
            message: "User updated successfully",
            user: {
                id: updatedUser.id.toString(),
                name: updatedUser.name,
                phone: updatedUser.phone,
                email: updatedUser.email,
                referralCode: updatedUser.referralCode,
                status: updatedUser.status,
                role: roleModel ?? null,
            },
        });
    }
    catch (error) {
        console.error("FindModaretor Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error",
            error: error instanceof Error ? error.message : "Unknown error",
        });
    }
}