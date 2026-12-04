// Gemeinsame Saat für die Arbeitstisch-Proben (04.12.2026): Unterlagen, eine Mail, ein Mail-Anhang, ein Foto.
export async function saeen(page) {
  await page.waitForFunction(() => window.PBWorkspace && window.PBSuchFrage && typeof db !== 'undefined' && db && typeof idbPut === 'function');
  await page.evaluate(async () => {
    const now = Date.now(), day = 864e5;
    const add = async (name, category, extra = {}) => {
      const toks = tokens(name);
      const r = { hash: await sha256(new TextEncoder().encode(name).buffer), name, path: 'Unterlagen/' + name, type: 'application/pdf', ext: 'pdf', date: now - day, size: 21000, snippet: name, summary: '', vector: buildVector(toks), tf: termFreq(toks), category, dirId: null, nameTokens: tokens(name), dupes: [], tags: [], ...extra };
      await idbPut('catalog', r); CATALOG.push(r); HASHSET.add(r.hash); return r;
    };
    window.atAdd = add;
    await add('Stromrechnung November.pdf', 'Rechnung', { kern: { art: 'Rechnung', artSicher: true, absender: 'Stadtwerke Kiel', bereich: 'Wohnen' } });
    await add('Mietvertrag Wohnung.pdf', 'Vertrag', { kern: { art: 'Vertrag', bereich: 'Wohnen' } });
    await add('Kfz-Versicherung 2027.pdf', 'Vertrag', { kern: { art: 'Versicherungsschein', bereich: 'Versicherungen' } });
    await add('Ihre Rechnung im Anhang', 'E-Mail', { type: 'message/rfc822', ext: 'eml', path: 'E-Mails/Stadtwerke/Ihre Rechnung im Anhang', mailBody: 'Guten Tag, anbei Ihre Rechnung.', mail: { from: 'Stadtwerke <service@stadtwerke.example>', subject: 'Ihre Rechnung im Anhang', date: new Date(now - day).toISOString(), messageId: '<r1@stadtwerke.example>' }, mailRemote: { account: 'k1', folder: 'INBOX', validity: 1, uid: 7, messageId: '<r1@stadtwerke.example>' }, kern: { art: 'Rechnung', artSicher: true, absender: 'Stadtwerke' } });
    await add('Urlaub Ostsee.jpg', 'Foto', { type: 'image/jpeg', ext: 'jpg', path: 'Fotos/Urlaub Ostsee.jpg' });
    rebuildIndex(); refreshAll();
  });
}
