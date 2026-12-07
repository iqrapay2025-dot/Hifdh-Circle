import { Router, type IRouter } from "express";
import healthRouter from "./health";
import learningRouter from "./learning";
import feedbackRouter from "./feedback";

const router: IRouter = Router();

router.use(healthRouter);
router.use(learningRouter);
router.use(feedbackRouter);

export default router;
