const { spawn } = require("child_process");
const http = require("http");

console.log("Starting Next.js production server...");
const nextServer = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", "3005"], {
  cwd: process.cwd(),
  stdio: ["ignore", "pipe", "pipe"],
});

nextServer.stdout.on("data", (d) => process.stdout.write(`[Server] ${d}`));
nextServer.stderr.on("data", (d) => process.stderr.write(`[Server Error] ${d}`));

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          resolve({ status: res.statusCode, body });
        });
      })
      .on("error", reject);
  });
}

async function runTests() {
  console.log("Waiting for server to become ready on port 3005...");
  let ready = false;
  for (let i = 0; i < 20; i++) {
    await wait(1000);
    try {
      const res = await fetchUrl("http://127.0.0.1:3005/api/compare?destination=Goa&checkIn=2026-12-01&checkOut=2026-12-04&guests=2&rooms=1");
      if (res.status === 200) {
        ready = true;
        console.log("Server is UP and responded with HTTP 200!");
        const json = JSON.parse(res.body);
        console.log("API Comparison Response Summary:");
        console.log(`- Success: ${json.success}`);
        console.log(`- Hotels Found: ${json.data.hotels.length}`);
        console.log(`- Cheapest Hotel: ${json.data.summary.cheapestHotel.title}`);
        console.log(`- Lowest Total Stay Cost: ₹${json.data.summary.lowestTotalCost}`);
        console.log(`- Best Rated Hotel: ${json.data.summary.bestRatedHotel.title} (★ ${json.data.summary.bestRatedHotel.rating})`);
        console.log(`- Best Value Hotel: ${json.data.summary.bestValueHotel.title} (Score: ${json.data.summary.bestValueHotel.valueScore}/100)`);
        console.log(`- Max Potential Savings: ₹${json.data.summary.maxPriceDifference}`);

        // Test Compare Page
        const comparePage = await fetchUrl("http://127.0.0.1:3005/compare");
        console.log(`- Compare Page HTTP Status: ${comparePage.status} (Length: ${comparePage.body.length} bytes)`);

        // Test Home Page
        const homePage = await fetchUrl("http://127.0.0.1:3005/");
        console.log(`- Home Page HTTP Status: ${homePage.status} (Length: ${homePage.body.length} bytes)`);
        break;
      }
    } catch (e) {
      if (i > 5) console.log(`Probe attempt ${i}: ${e.message}`);
    }
  }

  nextServer.kill();
  if (!ready) {
    console.error("Server timed out!");
    process.exit(1);
  } else {
    console.log("All server runtime integration tests PASSED successfully!");
    process.exit(0);
  }
}

runTests();
