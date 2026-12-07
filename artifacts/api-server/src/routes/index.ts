import { Router, type IRouter } from "express";
import healthRouter from "./health";
import learningRouter from "./learning";
import feedbackRouter from "./feedback";
import feedbackRecordingsRouter from "./feedback-recordings";
import reviewSessionsRouter from "./review-sessions";
import weeklyReviewsRouter from "./weekly-reviews";
import notificationsRouter from "./notifications";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(learningRouter);
router.use(feedbackRouter);
router.use(feedbackRecordingsRouter);
router.use(reviewSessionsRouter);
router.use(weeklyReviewsRouter);
router.use(notificationsRouter);
router.use(adminRouter);

export default router;
