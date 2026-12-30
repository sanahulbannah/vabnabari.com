import type { Request, Response } from "express";
import { auth } from "../lib/auth.ts";
import prisma from "../lib/prisma.ts";

const roleNames = ["Moderator", "Group Leader", "Manager"];

function sendError(res: Response, error: unknown) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Something went wrong" });
}

export async function getAllStaff(req: Request, res: Response) {
    try {
        const users = await prisma.user.findMany({
            where: {
                deletedAt: null,
                userRoleByUserId: { some: { role: { name: { in: roleNames } } } },
            },
            include: { userRoleByUserId: { include: { role: true } } },
            orderBy: { createdAt: "desc" },
        });

        return res.status(200).json({
            success: true,
            data: users.map((user) => ({
                id: user.id.toString(),
                name: user.name,
                email: user.email ?? "",
                phone: user.phone,
                referralCode: user.referralCode ?? "",
                status: user.status,
                role: user.userRoleByUserId.find((item) => roleNames.includes(item.role.name))?.role.name,
            })),
        });
    } catch (error) {
        return sendError(res, error);
    }
}

export async function createStaff(req: Request, res: Response) {
    let authUserId = "";

    try {
        const name = req.body.name?.trim();
        const email = req.body.email?.trim().toLowerCase();
        const phone = req.body.phone?.trim();
        const password = req.body.password;
        const role = req.body.role;
        const referralCode = req.body.referralCode?.trim().toUpperCase();
        const status = req.body.status ?? true;

        if (!name || !email || !phone || !password || !referralCode || !role) {
            return res.status(400).json({ message: "All fields are required" });
        }
        if (!roleNames.includes(role)) {
            return res.status(400).json({ message: "Invalid role" });
        }

        const oldUser = await prisma.user.findFirst({
            where: { OR: [{ email }, { phone }, { referralCode }] },
        });
        const oldAuthUser = await prisma.authUser.findFirst({
            where: { OR: [{ email }, { phone }] },
        });

        if (oldUser || oldAuthUser) {
            return res.status(409).json({ message: "Email, phone or code already used" });
        }

        const result = await auth.api.signUpEmail({
            body: { name, email, password, phone },
        });
        authUserId = result.user.id;

        const user = await prisma.user.upsert({
            where: { authUserId },
            update: { referralCode, status },
            create: { name, email, phone, referralCode, status, authUserId },
        });

        const savedRole = await prisma.role.upsert({
            where: { name: role },
            update: {},
            create: { name: role },
        });
        await prisma.userRole.create({
            data: { userId: user.id, roleId: savedRole.id },
        });

        return res.status(201).json({
            message: "Member created successfully",
            data: { id: user.id.toString(), name, email, phone, role, referralCode, status },
        });
    } catch (error) {
        if (authUserId) {
            await prisma.user.deleteMany({ where: { authUserId } }).catch(console.error);
            await prisma.authUser.delete({ where: { id: authUserId } }).catch(console.error);
        }
        return sendError(res, error);
    }
}

export async function updateStaff(req: Request, res: Response) {
    try {
        const id = BigInt(req.params.id as string);

        const name = req.body.name?.trim() || undefined;
        const email = req.body.email?.trim().toLowerCase() || undefined;
        const phone = req.body.phone?.trim() || undefined;
        const referralCode = req.body.referralCode?.trim().toUpperCase() || undefined;
        const { role, status } = req.body;

        if (role && !roleNames.includes(role)) {
            return res.status(400).json({ message: "Invalid role" });
        }

        const oldUser = await prisma.user.findUnique({ where: { id } });
        if (!oldUser) {
            return res.status(404).json({ message: "Staff not found" });
        }

        const existingUser = await prisma.user.findFirst({
            where: {
                id: { not: id },
                OR: [
                    ...(email ? [{ email }] : []),
                    ...(phone ? [{ phone }] : []),
                    ...(referralCode ? [{ referralCode }] : []),
                ],
            },
        });
        if (existingUser) {
            return res.status(409).json({ message: "Email, phone or code already used" });
        }

        await prisma.user.update({
            where: { id },
            data: { name, email, phone, referralCode, status },
        });
        if (oldUser.authUserId) {
            await prisma.authUser.update({
                where: { id: oldUser.authUserId },
                data: { name, email, phone },
            });
        }

        if (role) {
            const savedRole = await prisma.role.upsert({
                where: { name: role },
                update: {},
                create: { name: role },
            });

       
            
            await prisma.$transaction([
                prisma.userRole.deleteMany({
                    where: { userId: id, role: { name: { in: roleNames } } },
                }),
                prisma.userRole.create({ data: { userId: id, roleId: savedRole.id } }),
            ]);
        }

        return res.status(200).json({ success: true, message: "Staff updated successfully" });
    } catch (error) {
        return sendError(res, error);
    }
}


export async function deleteStaff(req: Request, res: Response) {
    try {
        const id = BigInt(req.params.id as string);

        const user = await prisma.user.findUnique({ where: { id } });
        if (!user) {
            return res.status(404).json({ success: false, message: "Staff not found" });
        }

        await prisma.$transaction([
            prisma.userRole.deleteMany({
                where: { userId: id, role: { name: { in: roleNames } } },
            }),
            prisma.user.update({ where: { id }, data: { referralCode: null } }),
        ]);

        return res.status(200).json({ success: true, message: "Staff removed successfully" });
    } catch (error) {
        return sendError(res, error);
    }
}