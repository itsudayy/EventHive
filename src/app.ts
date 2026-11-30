import express, { type Application, type Request, type Response } from "express";
import cors from "cors";
import { errorHandler } from "./middleware/error.middleware";
import { authRouter } from "./modules/auth/auth.route";
import { bookingRouter } from "./modules/booking/booking.route";
import { eventRouter } from "./modules/event/event.route";
import { sendResponse } from "./utils/sendResponse";

const app: Application = express();

app.use(cors());
app.use(express.json());

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

app.get("/", (_req: Request, res: Response) => {
  sendResponse(res, 200, "EventHive API is running", null);
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use(errorHandler);

export default app;
