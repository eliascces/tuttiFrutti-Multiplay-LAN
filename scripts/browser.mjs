import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { createApp } from "../server.js";

const { server, sockets } = createApp();
await new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(0, "127.0.0.1", resolve);
});
const url = "http://127.0.0.1:" + server.address().port + "/";
const shots = process.env.TUTTI_SHOTS;
let browser;
try {
  if (shots) await mkdir(shots, { recursive: true });
  browser = await chromium.launch({ executablePath: process.env.TUTTI_CHROME || undefined });
  await practice();
} finally {
  await browser?.close();
  await new Promise(resolve => sockets.close(resolve));
  await new Promise(resolve => server.close(resolve));
}

async function capture(page, filename) {
  if (!shots) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(shots, filename + ".png"), animations: "disabled" });
}

async function practice() {
  const page = await browser.newPage({ viewport: {width:1440,height:900} });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.clock.install();
  await page.goto(url);
  await page.getByRole("heading", { name: "Tutifruti." }).waitFor();
  await capture(page, "portada");
  await page.getByRole("button", { name: "Practicar", exact: true }).click();
  await page.getByRole("button", { name: "Empezar práctica" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill("Ana");
  await page.getByLabel("Apellido", { exact: true }).fill("A");
  await page.getByLabel("Ciudad/País", { exact: true }).fill("Ávila");
  await page.getByRole("button", { name: "Stop" }).click();
  assert.equal(await page.locator("#practice-total").textContent(), "20 puntos");
  await page.getByRole("button", { name: "Jugar otra letra" }).click();
  assert.equal(await page.getByLabel("Nombre", { exact: true }).inputValue(), "");
  assert.equal(await page.locator(".letter strong").textContent(), "B");
  await page.clock.runFor(120300);
  await page.getByRole("heading", { name: "Resultado individual" }).waitFor();
  assert.deepEqual(errors, []);
  await page.close();
  console.log("Chromium: práctica y reinicio");
}
