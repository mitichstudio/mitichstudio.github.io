"use strict";
// Dva skladišta sa istim funkcijama: Baza (Supabase) i Proba (izmišljeni podaci, samo u memoriji).
(() => {
  const P = window.PODESAVANJA || {}, KLJUC = "mitich-tim";
  const dan = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); };

  function Baza() {
    let s = null; try { s = JSON.parse(sessionStorage.getItem(KLJUC)); } catch {}
    const cuvaj = x => { s = x && { a: x.access_token, r: x.refresh_token, do: Date.now() + x.expires_in * 1000, id: x.user.id, email: x.user.email };
      s ? sessionStorage.setItem(KLJUC, JSON.stringify(s)) : sessionStorage.removeItem(KLJUC); };
    async function zovi(put, { m = "GET", telo, bez, zag = {} } = {}) {
      const h = { apikey: P.kljuc, ...zag }; if (telo) h["Content-Type"] = "application/json"; if (!bez && s) h.Authorization = "Bearer " + s.a;
      let o; try { o = await fetch(P.url + put, { method: m, headers: h, body: telo && JSON.stringify(telo), cache: "no-store" }); }
      catch { throw Error("Nema veze sa bazom. Proveri internet i probaj ponovo."); }
      const t = await o.text(), j = t ? JSON.parse(t) : null;
      if (!o.ok) { const e = Error(put.startsWith("/rest") && o.status === 403 ? "Nemaš dozvolu za ovo." : j?.msg || j?.message || j?.error_description || "Greška " + o.status); e.kod = j?.error_code || j?.code; e.st = o.status; throw e; }
      return j;
    }
    let osv = null;
    const sveze = async () => { if (!s) throw Error("Prijavi se ponovo."); if (s.do - Date.now() > 60000) return;
      osv ??= zovi("/auth/v1/token?grant_type=refresh_token", { m: "POST", bez: 1, telo: { refresh_token: s.r } }).then(cuvaj).finally(() => osv = null);
      try { await osv; } catch (e) { if (e.st) cuvaj(null); throw e.st ? Error("Prijava je istekla. Prijavi se ponovo.") : e; } };
    const rest = async (put, o) => { await sveze(); return zovi("/rest/v1/" + put, o); };
    const jedan = r => { if (!r?.length) throw Error("Nije sačuvano. Nemaš pristup ili stavka više ne postoji."); return r[0]; };
    const V = { Prefer: "return=representation" };
    return {
      proba: false, prijavljen: () => !!s,
      async prijava(email, password) { try { cuvaj(await zovi("/auth/v1/token?grant_type=password", { m: "POST", bez: 1, telo: { email, password } })); }
        catch (e) { throw e.kod === "invalid_credentials" ? Error("E-pošta ili lozinka nije tačna.") : e; } },
      async nov(email, password) { try { const x = await zovi("/auth/v1/signup", { m: "POST", bez: 1, telo: { email, password } });
          if (!x.access_token) throw Error("U bazi je uključena potvrda e-pošte. Javi vlasniku."); cuvaj(x); }
        catch (e) { throw e.kod === "user_already_exists" ? Error("Nalog sa tom e-poštom već postoji. Prijavi se.") : e.kod === "weak_password" ? Error("Lozinka je preslaba. Izaberi dužu.") : e; } },
      async odjava() { try { await zovi("/auth/v1/logout?scope=local", { m: "POST" }); } catch {} cuvaj(null); },
      async ja() { return (await rest("nalozi?select=*&id=eq." + s.id))[0] || null; },
      sve: t => rest(t + "?select=*"),
      dodaj: async (t, d) => jedan(await rest(t, { m: "POST", telo: d, zag: V })),
      menjaj: async (t, id, d, k = "id") => jedan(await rest(`${t}?${k}=eq.${encodeURIComponent(id)}`, { m: "PATCH", telo: d, zag: V })),
      upisi: async (t, d) => jedan(await rest(t, { m: "POST", telo: d, zag: { Prefer: "return=representation,resolution=merge-duplicates" } })),
      brisi: async (t, id) => jedan(await rest(`${t}?id=eq.${encodeURIComponent(id)}`, { m: "DELETE", zag: V })),
      stanjeZadatka: (id, stanje) => rest("rpc/promeni_zadatak", { m: "POST", telo: { p_id: id, p_stanje: stanje } }),
      stanjeReci: () => rest("rpc/stanje_reci", { m: "POST", telo: {} }),
      upisiRec: r => rest("rpc/upisi_rec", { m: "POST", telo: { p_rec: r } })
    };
  }

  function Proba() {
    let kao = "vlasnik", n = 10;
    const D = {
      zaposleni: [
        { id: "z1", ime: "Primer Scenarista", grana: "Mitich Play", uloga: "Scenarista", email: "scenarista@primer.rs", telefon: "", vrsta: "Dogovor u timu", pocetak: dan(-20), status: "Radi" },
        { id: "z2", ime: "Primer Montažer", grana: "Mitich Studio", uloga: "Montaža videa", email: "montaza@primer.rs", telefon: "", vrsta: "Ugovor o radu", pocetak: dan(10), status: "U pripremi" }],
      zaposleni_privatno: [{ zaposleni_id: "z1", beleska: "Izmišljena beleška. Vidi je samo vlasnik.", papiri: { ugovor: true, kopija: true, osiguranje: true, uloga: true } }, { zaposleni_id: "z2", beleska: "", papiri: { ugovor: true } }],
      nalozi: [{ id: "n0", email: "vlasnik@primer.rs", uloga: "vlasnik", aktivan: true, zaposleni_id: null }, { id: "n1", email: "scenarista@primer.rs", uloga: "zaposleni", aktivan: true, zaposleni_id: "z1" }, { id: "a7c41e90-0000", email: "montaza@primer.rs", uloga: "zaposleni", aktivan: false, zaposleni_id: null }],
      zadaci: [{ id: "d1", zaposleni_id: "z1", naslov: "Tri ideje za sledeću igricu", opis: "Svaka ideja u tri rečenice.", rok: dan(4), stanje: "Radim" }, { id: "d2", zaposleni_id: "z1", naslov: "Likovi za izabranu priču", opis: "", rok: dan(-2), stanje: "Novo" }],
      odsustva: [{ id: "o1", zaposleni_id: "z1", od: dan(12), do_dana: dan(15), vrsta: "Odmor", stanje: "Čeka" }],
      kalendar: [["k1", "Primer: najava epizode", 1, "19:00", "Mitich Studio"], ["k2", "Primer: premijera epizode", 2, "21:00", "Mitich Studio"], ["k3", "Primer: snimanje tutorijala", 4, "", "Mitich Logic"], ["k4", "Primer: tutorijal izlazi", 8, "18:00", "Mitich Logic"], ["k5", "Primer: proba nove igrice", 11, "", "Mitich Play"], ["k6", "Primer: isečak za TikTok", 14, "19:00", "Mitich Studio"], ["k7", "Primer: sastanak celog tima", 17, "12:00", "Mitich Systems AI"], ["k8", "Primer: igrica izlazi", 24, "18:00", "Mitich Play"]].map(([id, naslov, d, vreme, grana]) => ({ id, naslov, datum: dan(d), vreme, grana, opis: "", veza: id === "k8" ? "k7" : null }))
    };
    const moj = r => r.zaposleni_id === "z1" || r.id === "z1";
    const nadji = (t, id, k = "id") => { const x = D[t].find(r => r[k] === id); if (!x) throw Error("Stavka više ne postoji."); return x; };
    return {
      proba: true, prijavljen: () => true, kao: () => kao, promeni: x => { kao = x; },
      async ja() { return kao === "vlasnik" ? D.nalozi[0] : D.nalozi[1]; },
      async sve(t) { return structuredClone(kao === "vlasnik" ? D[t] : t === "kalendar" ? D[t] : t === "zaposleni_privatno" || t === "nalozi" ? [] : D[t].filter(moj)); },
      async dodaj(t, d) { const x = { id: "x" + n++, ...(t === "odsustva" ? { stanje: "Čeka" } : t === "zadaci" ? { stanje: "Novo" } : {}), ...d }; D[t].push(x); return x; },
      async menjaj(t, id, d, k) { return Object.assign(nadji(t, id, k), d); },
      async upisi(t, d) { const i = D[t].findIndex(r => r.zaposleni_id === d.zaposleni_id); i < 0 ? D[t].push(d) : D[t][i] = d; return d; },
      async brisi(t, id) { nadji(t, id); D[t] = D[t].filter(r => r.id !== id);
        if (t === "zaposleni") { for (const k of ["zaposleni_privatno", "zadaci", "odsustva"]) D[k] = D[k].filter(r => r.zaposleni_id !== id); D.nalozi.forEach(r => { if (r.zaposleni_id === id) r.zaposleni_id = null; }); } },
      async stanjeZadatka(id, stanje) { nadji("zadaci", id).stanje = stanje; },
      async stanjeReci() { return "otkljucano"; }
    };
  }
  window.SKLADISTE = P.url && P.kljuc ? Baza() : Proba();
})();
