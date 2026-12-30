
import type { NextFunction, Response } from "express";
import type { Request } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth.ts";
import prisma from "../lib/prisma.ts";

const authURL = new URL(
  process.env.BETTER_AUTH_URL ?? "https://api.vabnabari.com"
);

const authOrigin = authURL.origin;

const jwks = createRemoteJWKSet(
  new URL("/api/auth/jwks", authURL)
);

const getConfiguredAdminEmail = () =>
  process.env.ADMIN_EMAIL?.trim().toLowerCase();

export const isConfiguredAdmin = (email: string) => {
  const adminEmail = getConfiguredAdminEmail();

  return Boolean(
    adminEmail && email.trim().toLowerCase() === adminEmail
  );
};

export interface AuthRequest extends Request {
  authUser?: {
    id: string;
    businessUserId: string;
    name: string;
    email: string;
    roles: string[];
    permissions: string[];
  };
}

async function getAuthUserId(req: AuthRequest) {
  const authorization = req.headers.authorization;

  if (authorization?.startsWith("Bearer ")) {
    const token = authorization.slice(7).trim();

    if (token) {
      try {
        const { payload } = await jwtVerify(token, jwks, {
          issuer: authOrigin,
          audience: authOrigin,
        });

        if (typeof payload.sub === "string") {
          return payload.sub;
        }
      } catch {
        // Invalid token: try session authentication.
      }
    }
  }

  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  return session?.user.id;
}

export async function ensureBusinessUser(authUserId: string) {
  return prisma.$transaction(async (tx) => {
    const authUser = await tx.authUser.findUnique({
      where: { id: authUserId },
    });

    if (!authUser) {
      throw new Error("Better Auth user not found");
    }

    let user = await tx.user.findUnique({
      where: { authUserId },
    });

    if (!user) {
      const existingUser = await tx.user.findFirst({
        where: {
          OR: [
            { email: authUser.email },
            { phone: authUser.phone },
          ],
        },
      });

      if (existingUser) {
        throw new Error(
          "This email or phone is already linked to another business account"
        );
      }

      user = await tx.user.create({
        data: {
          name: authUser.name,
          email: authUser.email,
          phone: authUser.phone,
          authUserId,
        },
      });
    }

    const configuredAdmin = isConfiguredAdmin(authUser.email);

    const currentRoles = await tx.userRole.findMany({
      where: { userId: user.id },
      include: { role: true },
    });

    let desiredRoleName: string;

    if (configuredAdmin) {
      desiredRoleName = "ADMIN";
    } else if (currentRoles.length > 1) {
      throw new Error(
        `User ${user.id} has multiple roles. Fix the role assignments first.`
      );
    } else if (
      currentRoles.length === 1 &&
      currentRoles[0].role.name !== "ADMIN"
    ) {
      desiredRoleName = currentRoles[0].role.name;
    } else {
      desiredRoleName = "CUSTOMER";
    }

    const desiredRole = await tx.role.upsert({
      where: { name: desiredRoleName },
      update: {},
      create: { name: desiredRoleName },
    });

    const alreadyHasOnlyDesiredRole =
      currentRoles.length === 1 &&
      currentRoles[0].roleId === desiredRole.id;

    if (!alreadyHasOnlyDesiredRole) {
      await tx.userRole.deleteMany({
        where: { userId: user.id },
      });

      await tx.userRole.create({
        data: {
          userId: user.id,
          roleId: desiredRole.id,
        },
      });
    }

    return user;
  });
}

export async function getAuthenticatedUser(
  req: AuthRequest
): Promise<NonNullable<AuthRequest["authUser"]> | null> {
  const authUserId = await getAuthUserId(req);

  if (!authUserId) {
    return null;
  }

  await ensureBusinessUser(authUserId);

  const user = await prisma.user.findFirst({
    where: {
      authUserId,
      status: true,
      deletedAt: null,
    },
    include: {
      authUser: true,
      userRoleByUserId: {
        include: {
          role: {
            include: {
              rolePermissionByRoleId: {
                include: {
                  permission: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!user || !user.authUser) {
    return null;
  }

  const roles = user.userRoleByUserId.map(
    (item) => item.role.name
  );

  const permissions = [
    ...new Set(
      user.userRoleByUserId.flatMap((item) =>
        item.role.rolePermissionByRoleId.map(
          (permission) => permission.permission.name
        )
      )
    ),
  ];

  return {
    id: user.authUser.id,
    businessUserId: user.id.toString(),
    name: user.name,
    email: user.authUser.email,
    roles,
    permissions,
  };
}

// Admin-only middleware
export async function authenticateAdmin(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await getAuthenticatedUser(req);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required",
      });
    }

    if (!isConfiguredAdmin(user.email)) {
      return res.status(403).json({
        success: false,
        message: "Only the configured admin can access this resource.",
      });
    }

    req.authUser = {
      ...user,
      roles: ["ADMIN"],
    };

    return next();
  } catch (error) {
    console.error("Admin authentication error:", error);

    return res.status(403).json({
      success: false,
      message: "Admin access denied",
    });
  }
}

// Keep this export for existing routes using authenticate
export const authenticate = authenticateAdmin;

// Normal logged-in user middleware
export const authenticateUser = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await getAuthenticatedUser(req);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login first.",
      });
    }

    req.authUser = user;

    return next();
  } catch (error) {
    console.error("Authentication error:", error);

    return res.status(403).json({
      success: false,
      message: "Authentication failed",
    });
  }
};
