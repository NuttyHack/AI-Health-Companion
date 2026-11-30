import {
  type Request,
  type Response,
  type NextFunction,
} from "express";
import type { AuthUser } from "@workspace/api-zod";
import { getSupabaseUser } from "../lib/auth";

declare global {
  namespace Express {
    interface User extends AuthUser {}

    interface Request {
      user?: User;
      isAuthenticated(): this is AuthedRequest;
    }

    interface AuthedRequest extends Request {
      user: User;
    }
  }
}

function getBearerToken(req: Request): string | null {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) return null;

  const token = authorization.slice("Bearer ".length).trim();
  return token.length > 0 ? token : null;
}

/**
 * Resolves an optional Supabase user and attaches it to the request.
 * Routes that require sign-in should also use requireAuth.
 */
export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = getBearerToken(req);

    if (token) {
      req.user = (await getSupabaseUser(token)) ?? undefined;
    }

    req.isAuthenticated = function (this: Request) {
      return this.user != null;
    } as Request["isAuthenticated"];

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Rejects requests without a valid Supabase user.
 * Add this to protected routes, especially the AI and health-data routes.
 */
export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  next();
}