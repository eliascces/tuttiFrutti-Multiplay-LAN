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
  await multiplayer();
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


async function joinAs(page, code, name) {
  await page.goto(url);
  await page.getByRole("button", { name: "Unirse", exact: true }).click();
  await page.getByLabel("Tu nombre").fill(name);
  await page.getByLabel("Código de sala").fill(code);
  await page.getByRole("button", { name: "Unirse", exact: true }).click();
  await page.getByRole("heading", { name: "Sala de espera" }).waitFor();
}

async function multiplayer() {
  const host = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  for (const page of [host, mobile]) page.on("pageerror", error => errors.push(error.message));
  await host.goto(url);
  await host.getByRole("button", { name: "Crear sala", exact: true }).click();
  await host.getByLabel("Tu nombre").fill("María");
  await host.getByRole("button", { name: "Crear sala", exact: true }).click();
  await host.getByRole("heading", { name: "Sala de espera" }).waitFor();
  const code = await host.locator("#room-code").textContent();
  assert.match(code, /^[A-Z]{6}$/);
  await joinAs(mobile, code, "José");
  await host.getByText("José", { exact: true }).waitFor();
  await host.getByLabel("Rondas", { exact: true }).fill("1");
  await mobile.getByRole("button", { name: "Estoy listo" }).click();
  await host.getByText("Listo", { exact: true }).waitFor();
  assert.equal(await host.getByLabel("Rondas", { exact: true }).inputValue(), "1");
  await host.getByRole("button", { name: "Guardar ajustes" }).click();
  await mobile.getByText("120 s · 1 ronda").waitFor();
  await capture(host, "sala");
  await host.getByRole("button", { name: "Estoy listo" }).click();
  await host.getByRole("button", { name: "Iniciar partida" }).click();
  await mobile.getByRole("heading", { name: "Ronda 1" }).waitFor();
  const letter = await host.locator(".letter strong").textContent();
  assert.equal(await mobile.locator(".letter strong").textContent(), letter);
  const shared = letter + "manda";
  await host.getByLabel("Nombre", { exact: true }).fill(shared);
  await mobile.getByLabel("Nombre", { exact: true }).fill(shared.toLowerCase());
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth && innerWidth <= 390));
  await mobile.getByLabel("Nombre", { exact: true }).press("Enter");
  assert.equal(await mobile.locator(":focus").getAttribute("name"), "surname");
  await mobile.getByText("Respuestas guardadas").waitFor();
  await mobile.reload();
  await mobile.getByRole("heading", { name: "Ronda 1" }).waitFor();
  assert.equal(await mobile.getByLabel("Nombre", { exact: true }).inputValue(), shared.toLowerCase());
  await capture(mobile, "ronda-movil");
  assert.ok(await mobile.getByRole("button", { name: "Stop" }).isVisible());
  await host.getByRole("button", { name: "Stop" }).click();
  await mobile.getByRole("heading", { name: "Respuestas de la ronda 1" }).waitFor();
  assert.equal(await host.getByText("5 pts", { exact: true }).count(), 2);
  await capture(host, "revision");
  await host.getByRole("button", { name: "Confirmar ronda" }).click();
  await mobile.getByRole("heading", { name: "Clasificación" }).waitFor();
  assert.equal(await mobile.locator(".rank").allTextContents().then(ranks => ranks.join("")), "1.1.");
  await capture(host, "clasificacion");
  await host.getByRole("button", { name: "Revancha" }).click();
  await mobile.getByRole("heading", { name: "Sala de espera" }).waitFor();
  assert.deepEqual(errors, []);
  await host.close();
  await mobile.close();
  console.log("Chromium: dos navegadores, Stop, duplicados, empate y revancha");
}
