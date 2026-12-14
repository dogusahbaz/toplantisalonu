import net from "node:net";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE = "http://localhost:3007";
const PORT = 2525;
const SETTINGS = path.join(process.cwd(), "data", "mail-settings.json");
const received = [];

const server = net.createServer((socket) => {
  let buffer = "";
  let inData = false;
  let data = "";
  socket.write("220 localhost ESMTP test\r\n");

  socket.on("data", (chunk) => {
    buffer += chunk.toString("utf8");
    let index;
    while ((index = buffer.indexOf("\r\n")) >= 0) {
      const line = buffer.slice(0, index);
      buffer = buffer.slice(index + 2);

      if (inData) {
        if (line === ".") {
          inData = false;
          received.push(data);
          data = "";
          socket.write("250 2.0.0 Ok: queued\r\n");
        } else {
          data += line + "\n";
        }
        continue;
      }

      const upper = line.toUpperCase();
      if (upper.startsWith("EHLO") || upper.startsWith("HELO")) {
        socket.write("250-localhost\r\n250 8BITMIME\r\n");
      } else if (upper.startsWith("MAIL FROM")) {
        socket.write("250 2.1.0 Ok\r\n");
      } else if (upper.startsWith("RCPT TO")) {
        socket.write("250 2.1.5 Ok\r\n");
      } else if (upper.startsWith("DATA")) {
        inData = true;
        socket.write("354 End data with <CR><LF>.<CR><LF>\r\n");
      } else if (upper.startsWith("QUIT")) {
        socket.write("221 2.0.0 Bye\r\n");
        socket.end();
      } else if (upper.startsWith("RSET") || upper.startsWith("NOOP")) {
        socket.write("250 2.0.0 Ok\r\n");
      } else {
        socket.write("250 2.0.0 Ok\r\n");
      }
    }
  });
});

await new Promise((resolve) => server.listen(PORT, "127.0.0.1", resolve));

fs.mkdirSync(path.dirname(SETTINGS), { recursive: true });
fs.writeFileSync(
  SETTINGS,
  JSON.stringify(
    {
      enabled: true,
      host: "127.0.0.1",
      port: PORT,
      secure: false,
      user: "",
      password: "",
      fromName: "BATIÇİM Test",
      fromEmail: "toplanti@baticim.com.tr",
    },
    null,
    2,
  ),
  "utf8",
);

const browser = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await browser.newContext({ locale: "tr-TR" });
const page = await ctx.newPage();
await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Demo yönetici/ }).click();
await page.waitForURL(/\/dashboard/, { timeout: 20000 });

const testResponse = await page.request.post(`${BASE}/api/admin/mail/test`);
console.log("test endpoint:", testResponse.status(), await testResponse.text());

const reservationResponse = await page.request.post(`${BASE}/api/mail/reservation`, {
  data: {
    reservation: {
      id: "mail-test-1",
      resourceId: "r1",
      ownerId: "u1",
      ownerName: "Gökhan Şahbaz",
      subject: "SMTP Entegrasyon Testi",
      date: new Date().toISOString().slice(0, 10),
      startMin: 600,
      endMin: 660,
      status: "approved",
      attendees: 4,
    },
    resourceName: "İdari Bina 2 Mavi Salon",
    location: "İdari Bina 2",
  },
});
console.log("reservation endpoint:", reservationResponse.status(), await reservationResponse.text());

await page.waitForTimeout(600);

console.log("received mails:", received.length);
for (const mail of received) {
  const subject = /^Subject: (.+)$/m.exec(mail)?.[1]?.trim();
  const to = /^To: (.+)$/m.exec(mail)?.[1]?.trim();
  console.log(" - to:", to, "| subject:", subject);
}

await browser.close();
await new Promise((resolve) => server.close(resolve));
fs.rmSync(SETTINGS, { force: true });
