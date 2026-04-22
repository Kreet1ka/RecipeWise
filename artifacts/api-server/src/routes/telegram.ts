import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { db, profileTable } from "@workspace/db";
import { getBotUsername, getBotDeepLink } from "../lib/telegram";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/telegram/info", requireAuth, async (req, res): Promise<void> => {
  const username = getBotUsername();
  if (!username) {
    res.json({ enabled: false, username: null, deepLink: null, linked: false });
    return;
  }

  const [profile] = await db
    .select()
    .from(profileTable)
    .where(eq(profileTable.id, req.userId!));

  let deepLink = getBotDeepLink();
  let code = profile?.telegramLinkCode ?? null;

  if (!profile?.telegramId) {
    if (!code) {
      code = randomBytes(8).toString("hex");
      await db
        .update(profileTable)
        .set({ telegramLinkCode: code })
        .where(eq(profileTable.id, req.userId!));
    }
    deepLink = getBotDeepLink(code);
  }

  res.json({
    enabled: true,
    username,
    deepLink,
    linked: Boolean(profile?.telegramId),
  });
});

router.post("/telegram/unlink", requireAuth, async (req, res): Promise<void> => {
  await db
    .update(profileTable)
    .set({ telegramId: null, telegramLinkCode: null })
    .where(eq(profileTable.id, req.userId!));
  res.sendStatus(204);
});

export default router;
