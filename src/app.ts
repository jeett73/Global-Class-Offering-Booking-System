import cors from "cors";
import express from "express";
import fs from "fs";
import helmet from "helmet";
import path from "path";
import pinoHttp from "pino-http";
import swaggerUi from "swagger-ui-express";
import YAML from "yaml";
import { errorHandler } from "./errors";
import { parentRouter } from "./routes/parent";
import { teacherRouter } from "./routes/teacher";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(pinoHttp());

  const openApiPath = path.resolve(process.cwd(), "openapi.yaml");
  if (fs.existsSync(openApiPath)) {
    const document = YAML.parse(fs.readFileSync(openApiPath, "utf8"));
    app.use("/docs", swaggerUi.serve, swaggerUi.setup(document));
  }

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/teacher", teacherRouter);
  app.use("/api/parent", parentRouter);

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: "ROUTE_NOT_FOUND",
        message: "Route not found"
      }
    });
  });

  app.use(errorHandler);

  return app;
}
