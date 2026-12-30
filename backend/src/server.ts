import app from "./app.ts";

const PORT = Number(process.env.PORT) || Number(process.env.BACKEND_PORT) || 5000;

const server = app.listen(PORT, () => {
  console.log(`
  ====================================
   Vabna Bari Backend Server Started
  ====================================
   PORT: ${PORT}
   URL: http://localhost:${PORT}
   ENV: ${process.env.NODE_ENV || "development"}
  ====================================
  `);
});


process.on("SIGTERM", () => {
  console.log("SIGTERM received. Closing server...");

  server.close(() => {
    console.log("Server closed successfully.");
    process.exit(0);
  });
});

process.on("SIGINT", () => {
  console.log("SIGINT received. Closing server...");

  server.close(() => {
    console.log("Server closed successfully.");
    process.exit(0);
  });
});