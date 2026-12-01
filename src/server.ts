import app from "./app";
import { env } from "./config/env";
import { pool } from "./config/db";

const startServer = async () => {
  try {
    await pool.query("SELECT 1");
    console.log("Database connected");
    app.listen(env.PORT, () => {
      console.log(`Server running on port ${env.PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server", error);
    process.exit(1);
  }
};

if (!process.env.VERCEL) {
  startServer();
}

export default app;
