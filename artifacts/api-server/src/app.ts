import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import path from "node:path";
import { existsSync } from "node:fs";
import router from "./routes";
import { logger } from "./lib/logger";
import { authMiddleware } from "./middlewares/authMiddleware";

const app: Express = express();

const frontendDist = path.resolve(process.cwd(), "../mobile/dist");
const frontendIndex = path.join(frontendDist, "index.html");

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);

app.use(cors({ credentials: true, origin: true }));
app.use(cookieParser());
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(authMiddleware);

app.use("/api", router);
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API route not found" });
});

if (existsSync(frontendIndex)) {
  app.use(express.static(frontendDist));

  // Send the Expo app shell for browser routes such as /login.
  app.get(/.*/, (_req, res, next) => {
    res.sendFile(frontendIndex, (error) => {
      if (error) next(error);
    });
  });
} else {
  app.get("/", (_req, res) => {
    res
      .status(503)
      .send("The web app has not been built. Build artifacts/mobile/dist first.");
  });
}

export default app;