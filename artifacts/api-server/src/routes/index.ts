import { Router, type IRouter } from "express";
import healthRouter from "./health";
import recipesRouter from "./recipes";
import historyRouter from "./history";
import statsRouter from "./stats";
import profileRouter from "./profile";
import telegramRouter from "./telegram";

const router: IRouter = Router();

router.use(healthRouter);
router.use(recipesRouter);
router.use(historyRouter);
router.use(statsRouter);
router.use(profileRouter);
router.use(telegramRouter);

export default router;
