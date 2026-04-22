import { Router, type IRouter } from "express";
import { getBotUsername, getBotDeepLink } from "../lib/telegram";

const router: IRouter = Router();

router.get("/telegram/info", (_req, res) => {
  const username = getBotUsername();
  const deepLink = getBotDeepLink();
  res.json({
    enabled: Boolean(username),
    username,
    deepLink,
  });
});

export default router;
