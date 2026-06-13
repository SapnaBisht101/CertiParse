import { Router } from "express";

export const healthRouter = Router();

healthRouter.get("/health", (request, response) => {
  response.json({ status: "UP" });
});

