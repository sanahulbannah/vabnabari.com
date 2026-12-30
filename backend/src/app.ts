import express, {
  type Express,
  type Request,
  type Response,
} from "express";
import { authRoutes, registerAuthRoutes } from "./routes/auth.routes.ts";
import cors from "cors";
import { imageRoutes } from "./routes/image.route.ts";
import { categoryRoutes } from "./routes/category.routes.ts";
import { productsRoutes } from "./routes/products.route.ts";
import { UnitsRoutes } from "./routes/units.routes.ts";
import { staffRoutes } from "./routes/staff.routes.ts";
import { OrderRoutes } from "./routes/order.routes.ts";
import { commissionRoutes } from "./routes/commission.routes.ts";
import { orderReturnRoutes } from "./routes/orderReturn.routes.ts";
import { ShipmentRoutes } from "./routes/shipment.route.ts";
import { SettingRoutes } from "./routes/setting.routes.ts";
import { WebsiteContentRoutes } from "./routes/website-content.routes.ts";
import { contactRoutes } from "./routes/contact.routes.ts";
const app: Express = express();

app.set("trust proxy", 1);

const allowedOrigins = (
  process.env.FRONTEND_URL ||
  process.env.CORS_ORIGINS ||
  "https://vabnabari.com"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

registerAuthRoutes(app);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", authRoutes)
app.use("/api", imageRoutes)
app.use("/api", categoryRoutes)
app.use("/api", productsRoutes)
app.use("/api", UnitsRoutes)
app.use("/api", staffRoutes)
app.use("/api", OrderRoutes)
app.use("/api", commissionRoutes)
app.use("/api", orderReturnRoutes)
app.use("/api", ShipmentRoutes)
app.use("/api", SettingRoutes)
app.use("/api", WebsiteContentRoutes)
app.use("/api", contactRoutes)






app.get("/", (_req: Request, res: Response) => {
  res.send("Vabna Bari API is running!");
});


app.get("/api", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Vabna Bari Backend is healthy!",
    timestamp: new Date().toISOString(),
  });
});

export default app;
