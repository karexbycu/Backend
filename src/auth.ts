import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";
import { env } from "./config";
import { prisma } from "./db";
export type AuthRequest = Request & { auth?: { userId: string } };
export const signAccess = (id: string) =>
  jwt.sign({ sub: id }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
export const hashToken = (t: string) =>
  createHash("sha256").update(t).digest("hex");
export async function issueRefresh(userId: string) {
  const token = randomBytes(48).toString("base64url");
  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_DAYS * 86400000),
    },
  });
  return token;
}
export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const h = req.header("authorization");
    if (!h?.startsWith("Bearer "))
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    const p = jwt.verify(h.slice(7), env.JWT_SECRET) as jwt.JwtPayload;
    if (typeof p.sub !== "string") throw Error();
    const user = await prisma.user.findUnique({
      where: { id: p.sub },
      select: { id: true, status: true },
    });
    if (!user || user.status !== "ACTIVE")
      return res
        .status(401)
        .json({ success: false, message: "User unavailable" });
    req.auth = { userId: user.id };
    next();
  } catch {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired access token" });
  }
}
export function requirePermission(code: string) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.auth)
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    const u = await prisma.user.findUnique({
      where: { id: req.auth.userId },
      include: {
        roles: {
          include: {
            role: {
              include: { permissions: { include: { permission: true } } },
            },
          },
        },
      },
    });
    if (
      !u?.roles.some(
        (r) =>
          r.role.isActive &&
          r.role.permissions.some(
            (p) => p.permission.isActive && p.permission.code === code,
          ),
      )
    )
      return res
        .status(403)
        .json({ success: false, message: "Permission denied" });
    next();
  };
}
