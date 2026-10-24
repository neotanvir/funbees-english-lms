// FunBees English LMS - Production / Passenger Server Entry Point
const http = require("http");
const next = require("next");

// Distinguish between numeric TCP port and Phusion Passenger IPC domain socket
const rawPort = process.env.PORT;
const isSocket = Boolean(rawPort && isNaN(Number(rawPort)));
const port = isSocket ? 3000 : (rawPort ? parseInt(rawPort, 10) : 3000);
const hostname = process.env.HOSTNAME || (isSocket ? undefined : "0.0.0.0");
const dev = process.env.NODE_ENV !== "production";

const app = next({
  dev,
  ...(isSocket ? {} : { hostname, port }),
});
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const server = http.createServer(async (req, res) => {
      try {
        await handle(req, res);
      } catch (err) {
        console.error("Error occurred handling request:", req.url, err);
        res.statusCode = 500;
        res.end("Internal Server Error");
      }
    });

    // In Phusion Passenger, listenTarget can be a socket path string or numeric port
    const listenTarget = isSocket ? rawPort : port;

    server.listen(listenTarget, (err) => {
      if (err) throw err;
      const targetDesc = isSocket ? `socket [${listenTarget}]` : `http://${hostname || "localhost"}:${port}`;
      console.log(`> FunBees English LMS ready on ${targetDesc}`);
      console.log(`> Environment: ${process.env.NODE_ENV || "development"}`);
    });

    // Graceful shutdown handling for Passenger worker recycling
    process.on("SIGTERM", () => {
      console.log("> SIGTERM received, shutting down gracefully...");
      server.close(() => {
        console.log("> Server closed");
        process.exit(0);
      });
    });
  })
  .catch((err) => {
    console.error("> Error preparing Next.js server:", err);
    process.exit(1);
  });
