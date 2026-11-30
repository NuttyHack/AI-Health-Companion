import { Router, type IRouter, type Request, type Response } from "express";
import { GetCurrentAuthUserResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/auth/user", (req: Request, res: Response) => {
  const user = req.isAuthenticated() ? req.user : null;

  res.json(
    GetCurrentAuthUserResponse.parse({
      user: user ?? null,
    }),
  );
});

export default router;