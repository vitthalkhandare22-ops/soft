import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Notification Dispatch Route
  app.post("/api/sms/send", async (req, res) => {
    const { mobile, message } = req.body ?? {};

    if (typeof mobile !== "string" || mobile.trim().length < 10) {
      return res.status(400).json({ status: "error", error: "Valid mobile number is required" });
    }

    if (typeof message !== "string" || message.trim().length === 0) {
      return res.status(400).json({ status: "error", error: "Message text is required" });
    }

    return res.json({
      status: "success",
      message: "Notification dispatched",
      data: {
        mobile: mobile.trim(),
        message: message.trim(),
      },
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
