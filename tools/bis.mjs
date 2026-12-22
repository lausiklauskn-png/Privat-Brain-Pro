// Warten auf eine Bedingung, die selbst wartet (IndexedDB …). page.waitForFunction mit einer async-Funktion gilt SOFORT als erfüllt, weil ein
// Promise immer „wahr“ ist (Fund Private Akte über HS5, 22.12.2026; hier nachgemessen: 21 ms). Wächter: tools/test-bis.mjs.
export async function bis(page, fn, arg, { timeout = 30000 } = {}) {
  const ende = Date.now() + timeout;
  for (;;) { if (await page.evaluate(fn, arg)) return; if (Date.now() > ende) throw new Error(`bis: Bedingung nach ${timeout} ms nicht erfüllt: ${String(fn).slice(0, 160)}`); await new Promise((r) => setTimeout(r, 50)); }
}
