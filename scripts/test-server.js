const http = require("http");
const next = require("next");

async function runTest() {
  const port = 3055;
  const dev = false;
  const app = next({ dev, hostname: "127.0.0.1", port });
  const handle = app.getRequestHandler();

  await app.prepare();

  const server = http.createServer(async (req, res) => {
    try {
      await handle(req, res);
    } catch (err) {
      console.error("Test handler error:", err);
      res.statusCode = 500;
      res.end("Internal Server Error");
    }
  });

  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  console.log(`Test server listening on http://127.0.0.1:${port}`);

  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}/api/health`, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        console.log(`Health endpoint status code: ${res.statusCode}`);
        console.log(`Health endpoint response: ${data}`);
        server.close(() => {
          if (res.statusCode === 200) {
            resolve();
          } else {
            reject(new Error(`Unexpected status code: ${res.statusCode}`));
          }
        });
      });
    }).on("error", (err) => {
      server.close(() => reject(err));
    });
  });
}

runTest()
  .then(() => {
    console.log("SMOKE TEST PASSED: /api/health returned 200 OK");
    process.exit(0);
  })
  .catch((err) => {
    console.error("SMOKE TEST FAILED:", err);
    process.exit(1);
  });
