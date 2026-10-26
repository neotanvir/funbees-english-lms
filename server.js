// FunBees English LMS - Production / Passenger Server Entry Point
const http = require("http");
const next = require("next");

// Distinguish between numeric TCP port and Phusion Passenger IPC domain socket
const rawPort = process.env.PORT;
const isSocket = Boolean(rawPort && isNaN(Number(rawPort)));
const port = isSocket ? 3000 : (rawPort ? parseInt(rawPort, 10) : 3000);
const hostname = process.env.HOSTNAME || (isSocket ? undefined : "0.0.0.0");
const dev = process.env.NODE_ENV !== "production";

// Under Phusion Passenger the app listens on an IPC socket, so it has no TCP
// address of its own. Server Actions that call redirect() still need an absolute
// origin, and with none configured Next falls back to http://0.0.0.0:3000 —
// nothing listens there, so the redirect fails with ECONNREFUSED and the sign-in
// flow logs "failed to get redirect response". Point Next at the public origin
// the deployment already defines. Next reads this before any request is served.
if (!process.env.__NEXT_PRIVATE_ORIGIN && process.env.NEXT_PUBLIC_SITE_URL) {
  process.env.__NEXT_PRIVATE_ORIGIN = process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
}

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
