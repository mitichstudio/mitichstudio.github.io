"use strict";
(() => {
  const S = window.SKLADISTE, app = document.getElementById("app"), por = document.getElementById("poruka");
  const GRANE = ["Mitich Studio", "Mitich Logic", "Mitich Play", "Mitich Systems AI"], STATUSI = ["U pripremi", "Radi", "Pauza", "Otišao"],
    VRSTE = ["Dogovor u timu", "Ugovor o radu", "Ugovor o delu", "Drugi ugovor"], STANJA = ["Novo", "Radim", "Gotovo"], ODS = ["Odmor", "Slobodan dan", "Drugo"],
    PAPIRI = { ugovor: "Ugovor ili dogovor je potpisan", kopija: "Zaposleni ima svoj primerak", osiguranje: "Prijava na osiguranje je predata ili nije potrebna (pitaj knjigovođu)", uloga: "Uloga i zadaci su objašnjeni" };
  let ja, D = {}, str = "";
  // Sav tekst ide kroz textContent, pa tuđi unos ne može da postane kod.
  const el = (t, a = {}, ...d) => { const e = document.createElement(t);
    for (const [k, v] of Object.entries(a)) { if (v == null || v === false) continue; if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "class") e.className = v; else if (k === "value") e.value = v; else if (k === "checked") e.checked = v; else e.setAttribute(k, v === true ? "" : v); }
    e.append(...d.flat(Infinity).filter(x => x != null && x !== false)); return e; };
  const dugme = (t, f, c) => el("button", { type: "button", class: c, onclick: f }, t);
  const izbor = (op, v, a = {}) => { const s = el("select", a, op.map(o => Array.isArray(o) ? el("option", { value: o[0] }, o[1]) : el("option", { value: o }, o))); if (v != null) s.value = v; return s; };
  const polje = (n, e, c, m) => el("label", { class: c }, n, e, m && el("small", {}, m));
  let tm; const javi = t => { por.textContent = t; por.classList.add("vidi"); clearTimeout(tm); tm = setTimeout(() => por.classList.remove("vidi"), 4000); };
  const datum = d => d ? d.split("-").reverse().map(Number).join(". ") + "." : "bez datuma", danas = () => new Date().toLocaleDateString("sv-SE");
  const ko = id => D.zaposleni.find(z => z.id === id)?.ime || "Nepoznato", vl = () => ja.uloga === "vlasnik";
  const kod = id => id.replace(/-/g, "").slice(0, 8).toUpperCase().replace(/(.{4})/, "$1 ");
  const kasni = z => z.stanje !== "Gotovo" && z.rok && z.rok < danas();
  const papiri = id => D.zaposleni_privatno.find(p => p.zaposleni_id === id)?.papiri || {};
  const fali = id => Object.keys(PAPIRI).filter(k => !papiri(id)[k]).length;
  const boja = s => ({ Radi: "ok", Gotovo: "ok", Odobreno: "ok", "Čeka": "warn", "U pripremi": "warn", Odbijeno: "bad" })[s] || "";
  const st = (s, c = boja(s)) => el("span", { class: "st " + c }, s);
  const stavka = (n, o, ...d) => el("li", {}, el("div", { class: "t" }, el("b", {}, n), el("span", {}, o)), el("div", { class: "akc" }, d));
  const lista = (x, prazno) => x.length ? el("ul", { class: "lista" }, x) : el("p", { class: "prazno" }, prazno);
  const glava = (t, k, o, d) => [el("div", { class: "baner b-" + k }, el("div", {}, el("h1", {}, t), el("p", {}, o))), d && el("div", { class: "pod" }, d)];
  async function radi(f, ok) { try { await f(); await ucitaj(); if (ok) javi(ok); return true; } catch (e) { javi(e.message); if (!S.prijavljen()) kreni(); return false; } }

  async function ucitaj() {
    if (vl()) { const r = await S.stanjeReci(); if (r !== "otkljucano") { D = {}; document.querySelectorAll("dialog").forEach(d => d.close()); return tajnaRec(r === "nema"); } }
    const t = ["zaposleni", "zadaci", "odsustva", "kalendar", ...(vl() ? ["zaposleni_privatno", "nalozi"] : [])], r = await Promise.all(t.map(x => S.sve(x)));
    D = { zaposleni_privatno: [], nalozi: [] }; t.forEach((x, i) => D[x] = r[i]);
    D.zaposleni.sort((a, b) => a.ime.localeCompare(b.ime, "sr")); D.zadaci.sort((a, b) => (a.stanje === "Gotovo") - (b.stanje === "Gotovo") || (a.rok || "9").localeCompare(b.rok || "9")); D.odsustva.sort((a, b) => b.od.localeCompare(a.od));
    D.kalendar.sort((a, b) => (a.datum + (a.vreme || "")).localeCompare(b.datum + (b.vreme || "")));
    crtaj();
  }

  function dijalog(naslov, polja, sacuvaj, brisi) {
    const g = el("p", { class: "gr", role: "alert", hidden: true }), ok = el("button", { class: "gl" }, "Sačuvaj");
    const probaj = async f => { ok.disabled = true; try { await f(); d.close(); await ucitaj(); javi("Sačuvano."); } catch (e) { g.textContent = e.message; g.hidden = false; } ok.disabled = false; };
    const d = el("dialog", { "aria-label": naslov }, el("form", { onsubmit: e => { e.preventDefault(); probaj(sacuvaj); } }, el("h2", {}, naslov), el("div", { class: "polja" }, polja), g,
      el("div", { class: "dno" }, brisi && dugme("Obriši", () => confirm(brisi[0]) && probaj(brisi[1]), "los"), el("div", {}, dugme("Zatvori", () => d.close()), ok))));
    d.addEventListener("close", () => d.remove()); document.body.append(d); d.showModal();
  }
  const T = (v, a = {}) => el("input", { type: "text", maxlength: 120, value: v || "", ...a });

  function urediZaposlenog(z = {}) {
    const p = D.zaposleni_privatno.find(x => x.zaposleni_id === z.id) || { papiri: {} };
    const f = { ime: T(z.ime, { required: true }), uloga: T(z.uloga), grana: izbor(GRANE, z.grana || GRANE[0]), status: izbor(STATUSI, z.status || STATUSI[0]), vrsta: izbor(VRSTE, z.vrsta || VRSTE[0]), pocetak: T(z.pocetak, { type: "date" }), email: T(z.email, { type: "email" }), telefon: T(z.telefon, { type: "tel", maxlength: 40 }) };
    const b = el("textarea", { maxlength: 2000, value: p.beleska || "" }), c = Object.entries(PAPIRI).map(([k, t]) => [k, t, el("input", { type: "checkbox", checked: !!p.papiri[k] })]);
    dijalog(z.id ? "Izmeni zaposlenog" : "Novi zaposleni", [polje("Ime i prezime", f.ime, "ceo"), polje("Uloga", f.uloga), polje("Grana", f.grana), polje("Status", f.status), polje("Vrsta saradnje", f.vrsta), polje("Počinje", f.pocetak), polje("Telefon", f.telefon), polje("E-pošta", f.email, "ceo"),
      el("fieldset", { class: "ceo" }, el("legend", {}, "Papiri"), c.map(([, t, i]) => el("label", { class: "kv" }, i, t))),
      polje("Beleška", b, "ceo", "Vidiš je samo ti. Ne upisuj JMBG, broj lične karte, račun ni podatke o zdravlju.")],
      async () => { const d = {}; for (const k in f) d[k] = f[k].value.trim() || null; if (!d.ime) throw Error("Upiši ime i prezime.");
        z = z.id ? await S.menjaj("zaposleni", z.id, d) : await S.dodaj("zaposleni", d);
        await S.upisi("zaposleni_privatno", { zaposleni_id: z.id, beleska: b.value.trim(), papiri: Object.fromEntries(c.map(([k, , i]) => [k, i.checked])) }); },
      z.id && [`Obrisati zaposlenog ${z.ime}? Brišu se i njegovi zadaci i odsustva. To ne može da se vrati.`, () => S.brisi("zaposleni", z.id)]);
  }
  function urediZadatak(z = {}) {
    const k = izbor(D.zaposleni.map(x => [x.id, x.ime]), z.zaposleni_id), n = T(z.naslov, { required: true }), o = el("textarea", { maxlength: 2000, value: z.opis || "" }), r = T(z.rok, { type: "date" }), s = izbor(STANJA, z.stanje || "Novo");
    dijalog(z.id ? "Izmeni zadatak" : "Novi zadatak", [polje("Šta treba uraditi", n, "ceo"), polje("Ko radi", k), polje("Rok", r), polje("Stanje", s), polje("Opis", o, "ceo")],
      async () => { const d = { zaposleni_id: k.value, naslov: n.value.trim(), opis: o.value.trim(), rok: r.value || null, stanje: s.value }; if (!d.naslov) throw Error("Upiši šta treba uraditi."); z.id ? await S.menjaj("zadaci", z.id, d) : await S.dodaj("zadaci", d); },
      z.id && ["Obrisati ovaj zadatak? To ne može da se vrati.", () => S.brisi("zadaci", z.id)]);
  }
  function traziOdsustvo() {
    const a = T(danas(), { type: "date", required: true }), b = T(danas(), { type: "date", required: true }), v = izbor(ODS), k = vl() && izbor(D.zaposleni.map(x => [x.id, x.ime]));
    dijalog(vl() ? "Upiši odsustvo" : "Traži slobodno", [k && polje("Ko", k, "ceo"), polje("Od", a), polje("Do", b), polje("Vrsta", v, "ceo", "Razlog o zdravlju ne upisuj ovde.")],
      async () => { if (b.value < a.value) throw Error("Poslednji dan ne može da bude pre prvog."); await S.dodaj("odsustva", { zaposleni_id: vl() ? k.value : ja.zaposleni_id, od: a.value, do_dana: b.value, vrsta: v.value }); });
  }

  const MES = ["Januar", "Februar", "Mart", "April", "Maj", "Jun", "Jul", "Avgust", "Septembar", "Oktobar", "Novembar", "Decembar"], DAN = ["nedelja", "ponedeljak", "utorak", "sreda", "četvrtak", "petak", "subota"];
  const K = { m: danas().slice(0, 7), dan: null, pogled: { u: .4, n: .3, zum: 1, kretanje: !matchMedia("(prefers-reduced-motion: reduce)").matches } };
  try { const k = localStorage.getItem("mitich-tim-kretanje"); if (k) K.pogled.kretanje = k === "da"; } catch {}
  const uDanu = d => DAN[new Date(d + "T12:00").getDay()];
  function urediDogadjaj(z = {}) {
    const f = { naslov: T(z.naslov, { required: true }), datum: T(z.datum, { type: "date", required: true }), vreme: T(z.vreme?.slice(0, 5), { type: "time" }), grana: izbor(GRANE, z.grana || GRANE[0]), veza: izbor([["", "Samo redom u svojoj grani"], ...D.kalendar.filter(x => x.id !== z.id).map(x => [x.id, `${datum(x.datum)} ${x.naslov}`])], z.veza || ""), opis: el("textarea", { maxlength: 2000, value: z.opis || "" }) };
    dijalog(z.id ? "Izmeni događaj" : "Novi događaj", [polje("Šta se dešava", f.naslov, "ceo"), polje("Datum", f.datum), polje("Vreme", f.vreme), polje("Grana", f.grana), polje("Nastavlja se na", f.veza), polje("Opis", f.opis, "ceo", "Vide ga svi koji imaju pristup.")],
      async () => { const d = {}; for (const k in f) d[k] = f[k].value.trim() || null; if (!d.naslov) throw Error("Upiši šta se dešava."); z.id ? await S.menjaj("kalendar", z.id, d) : await S.dodaj("kalendar", d); K.m = d.datum.slice(0, 7); K.dan = d.datum; },
      z.id && [`Obrisati „${z.naslov}“ iz kalendara? To ne može da se vrati.`, () => S.brisi("kalendar", z.id)]);
  }
  function kalendar() {
    const [g, m] = K.m.split("-").map(Number), x = D.kalendar.filter(e => e.datum.startsWith(K.m)), vidi = K.dan ? x.filter(e => e.datum === K.dan) : x, p = el("canvas", { role: "img", "aria-label": `${MES[m - 1]} ${g}, događaja: ${x.length}. Isti događaji su u spisku ispod.` });
    const idi = k => { const d = new Date(g, m - 1 + k, 1); K.m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; K.dan = null; crtaj(); };
    const mz = MOZAK(p, { godina: g, mesec: m - 1, dogadjaji: x, danas: danas(), izabran: K.dan, pogled: K.pogled, klik: d => { const n = `${K.m}-${String(d).padStart(2, "0")}`; K.dan = K.dan === n ? null : n; crtaj(); } });
    const mali = (t, o, f) => el("button", { type: "button", "aria-label": o, title: o, onclick: f }, t);
    return [el("div", { class: "mozak" }, el("div", { class: "mvrh" }, el("h1", {}, `${MES[m - 1]} ${g}`), el("div", { class: "akc" }, mali("‹", "Prethodni mesec", () => idi(-1)), dugme("Danas", () => { K.m = danas().slice(0, 7); K.dan = danas(); crtaj(); }), mali("›", "Sledeći mesec", () => idi(1)), dugme(K.pogled.kretanje ? "Zaustavi" : "Pokreni", () => { K.pogled.kretanje = !K.pogled.kretanje; K.pogled.rastao = null; try { localStorage.setItem("mitich-tim-kretanje", K.pogled.kretanje ? "da" : "ne"); } catch {} crtaj(); }), mali("−", "Umanji", () => mz.zum(1 / 1.2)), mali("+", "Uvećaj", () => mz.zum(1.2)))), p,
        el("div", { class: "mdno" }, el("ul", {}, GRANE.map((n, i) => el("li", { class: "g" + i }, n))))),
      el("p", { class: "pom" }, "Prevuci da okreneš, dodirni dan da vidiš šta je tada."),
      (vl() || K.dan) && el("div", { class: "pod akc" }, vl() && dugme(K.dan ? `Dodaj za ${datum(K.dan)}` : "Dodaj događaj", () => urediDogadjaj({ datum: K.dan || (K.m === danas().slice(0, 7) ? danas() : K.m + "-01") }), "gl"), K.dan && dugme("Ceo mesec", () => { K.dan = null; crtaj(); })),
      lista(vidi.map(e => stavka(e.naslov, [`${uDanu(e.datum)}, ${datum(e.datum)}${e.vreme ? " u " + e.vreme.slice(0, 5) : ""}`, e.grana, e.opis].filter(Boolean).join(", "), vl() && dugme("Izmeni", () => urediDogadjaj(e)))), K.dan ? `Za ${uDanu(K.dan)}, ${datum(K.dan)} ništa nije upisano.` : "Ovog meseca još ništa nije upisano.")];
  }

  const redOdsustva = o => stavka(ko(o.zaposleni_id), `${o.vrsta}, ${datum(o.od)} do ${datum(o.do_dana)}`, st(o.stanje),
    o.stanje === "Čeka" && (vl() ? [dugme("Odobri", () => radi(() => S.menjaj("odsustva", o.id, { stanje: "Odobreno" }), "Odobreno."), "gl"), dugme("Odbij", () => radi(() => S.menjaj("odsustva", o.id, { stanje: "Odbijeno" }), "Odbijeno."))]
      : dugme("Povuci", () => radi(() => S.brisi("odsustva", o.id), "Zahtev je povučen."))));
  const redZadatka = z => stavka(z.naslov, [vl() && ko(z.zaposleni_id), z.rok ? "rok " + datum(z.rok) : "bez roka", z.opis].filter(Boolean).join(", "), kasni(z) && st("Kasni", "bad"),
    vl() ? [st(z.stanje), dugme("Izmeni", () => urediZadatak(z))] : izbor(STANJA, z.stanje, { "aria-label": "Stanje: " + z.naslov, onchange: e => radi(() => S.stanjeZadatka(z.id, e.target.value), "Sačuvano.") }));
  function redPristupa(n) {
    if (n.uloga === "vlasnik") return stavka(n.email, "Vlasnik", st("Ima pristup", "ok"));
    if (n.aktivan) return stavka(n.email, n.zaposleni_id ? "Povezan: " + ko(n.zaposleni_id) : "Nije povezan ni sa kim, pa ne vidi ništa", st("Ima pristup", "ok"), dugme("Ukini pristup", () => confirm(`Ukinuti pristup za ${n.email}?`) && radi(() => S.menjaj("nalozi", n.id, { aktivan: false, zaposleni_id: null }), "Pristup je ukinut."), "los"));
    const slob = D.zaposleni.filter(z => !D.nalozi.some(x => x.zaposleni_id === z.id)), i = slob.length ? izbor([["", "Izaberi zaposlenog"], ...slob.map(z => [z.id, z.ime])], "", { "aria-label": "Zaposleni za " + n.email }) : null;
    return stavka(n.email, "Kod: " + kod(n.id), i ? [i, dugme("Odobri", () => { if (!i.value) return javi("Prvo izaberi zaposlenog."); if (confirm(`Da li ti je ${ko(i.value)} lično rekao kod ${kod(n.id)}?`)) radi(() => S.menjaj("nalozi", n.id, { aktivan: true, zaposleni_id: i.value }), "Pristup je odobren."); }, "gl")] : st("Prvo dodaj zaposlenog", "warn"));
  }

  const STR = {
    Kalendar: kalendar,
    Pregled() {
      const x = [...D.nalozi.filter(n => !n.aktivan).map(redPristupa), ...D.odsustva.filter(o => o.stanje === "Čeka").map(redOdsustva), ...D.zadaci.filter(kasni).map(redZadatka),
        ...D.zaposleni.filter(z => z.status !== "Otišao" && fali(z.id)).map(z => stavka(z.ime, `Papiri: još ${fali(z.id)} od ${Object.keys(PAPIRI).length}`, dugme("Otvori", () => urediZaposlenog(z))))];
      return [glava("Pregled", "radionica", "Ovde je sve što čeka tebe."), lista(x, "Ništa ne čeka. Sve je sređeno.")];
    },
    Zaposleni() { return [glava("Zaposleni", "studio", "Ko je u timu.", dugme("Dodaj zaposlenog", () => urediZaposlenog(), "gl")), lista(D.zaposleni.map(z => stavka(z.ime, [z.uloga, z.grana, z.vrsta].filter(Boolean).join(", "), st(z.status), dugme("Otvori", () => urediZaposlenog(z)))), "Još nema nikoga. Dodaj prvog zaposlenog.")]; },
    Zadaci() { return [glava("Zadaci", "tastatura", "Šta se radi i do kada.", vl() && D.zaposleni.length > 0 && dugme("Dodaj zadatak", () => urediZadatak(), "gl")), lista(D.zadaci.map(redZadatka), vl() ? "Još nema zadataka." : "Trenutno nemaš zadataka.")]; },
    Odsustva() { return [glava("Odsustva", "izlog", "Ko je slobodan i kada.", (!vl() || D.zaposleni.length > 0) && dugme(vl() ? "Upiši odsustvo" : "Traži slobodno", traziOdsustvo, "gl")), lista(D.odsustva.map(redOdsustva), "Još nema odsustava.")]; },
    Pristup() { return [glava("Pristup", "vrata", "Ko sme da uđe u aplikaciju."), el("p", {}, "Zaposleni sam napravi nalog i dobije kod. Odobri ga tek kad ti lično kaže isti kod koji piše ovde."), lista(D.nalozi.map(redPristupa), "Nema naloga.")]; },
    "Moji podaci"() { const z = D.zaposleni[0]; return [glava("Moji podaci", "studio", "Šta piše o tebi."), z ? el("ul", { class: "lista" }, [["Ime i prezime", z.ime], ["Uloga", z.uloga], ["Grana", z.grana], ["Vrsta saradnje", z.vrsta], ["Počinje", datum(z.pocetak)], ["E-pošta", z.email], ["Telefon", z.telefon]].map(([a, b]) => stavka(a, b || "Nije upisano"))) : el("p", { class: "prazno" }, "Tvoji podaci još nisu upisani."), el("p", {}, "Ako nešto nije tačno, javi vlasniku.")]; }
  };
  function crtaj() {
    const s = vl() ? ["Pregled", "Kalendar", "Zaposleni", "Zadaci", "Odsustva", "Pristup"] : ["Zadaci", "Kalendar", "Odsustva", "Moji podaci"]; if (!s.includes(str)) str = s[0];
    app.replaceChildren(...[S.proba && el("div", { class: "proba" }, "Probni režim: podaci su izmišljeni i ne čuvaju se.", el("span", { class: "akc" }, "Gledaj kao", izbor([["vlasnik", "vlasnik"], ["zaposleni", "zaposleni"]], S.kao(), { "aria-label": "Gledaj kao", onchange: e => { S.promeni(e.target.value); str = ""; kreni(); } }))),
      el("header", {}, el("div", { class: "vrh" }, el("div", { class: "ime" }, "Mitich Tim"), el("div", { class: "ko" }, ja.email, !S.proba && dugme("Odjavi se", async () => { await S.odjava(); D = {}; kreni(); }))),
        el("nav", { "aria-label": "Glavni meni" }, s.map(x => el("button", { type: "button", "aria-current": x === str && "page", onclick: () => { str = x; crtaj(); } }, x)))), el("main", {}, STR[str]())].filter(Boolean));
  }

  function ulaz(nov) {
    const e = el("input", { type: "email", required: true, autocomplete: "username" }), l = el("input", { type: "password", required: true, minlength: nov ? 12 : null, maxlength: 72, autocomplete: nov ? "new-password" : "current-password" }), g = el("p", { class: "gr", role: "alert", hidden: true }), b = el("button", { class: "gl" }, nov ? "Napravi nalog" : "Prijavi se");
    app.replaceChildren(el("main", { class: "ulaz" }, el("h1", { class: "baner b-radionica" }, "Mitich Tim"), el("form", { onsubmit: async x => { x.preventDefault(); b.disabled = true; g.hidden = true; try { await (nov ? S.nov : S.prijava)(e.value.trim(), l.value); await kreni(); } catch (r) { g.textContent = r.message; g.hidden = false; b.disabled = false; } } },
      polje("E-pošta", e), polje("Lozinka", l, "", nov && "Najmanje 12 znakova. Nemoj onu koju već koristiš negde."), g, b), dugme(nov ? "Već imam nalog" : "Nemam nalog", () => ulaz(!nov))));
  }
  function tajnaRec(prva) {
    const R = { pogresno: "Reč nije tačna.", stop: "Previše pokušaja. Sačekaj 15 minuta.", kratko: "Reč mora da ima bar 4 znaka." };
    const pr = () => el("input", { type: "password", required: true, minlength: 4, maxlength: 60, autocomplete: "off" }), i = pr(), j = prva && pr(), g = el("p", { class: "gr", role: "alert", hidden: true }), b = el("button", { class: "gl" }, prva ? "Sačuvaj reč" : "Potvrdi");
    app.replaceChildren(el("main", { class: "ulaz" }, el("h1", { class: "baner b-radionica" }, prva ? "Postavi tajnu reč" : "Tajna reč"), el("form", { onsubmit: async x => { x.preventDefault(); b.disabled = true; g.hidden = true;
      try { if (j && i.value !== j.value) throw Error("Reči nisu iste."); const r = await S.upisiRec(i.value); if (r !== "ok") throw Error(R[r] || "Nije uspelo."); await kreni(); }
      catch (e) { if (!S.prijavljen()) { ulaz(); return javi(e.message); } g.textContent = e.message; g.hidden = false; b.disabled = false; i.value = ""; if (j) j.value = ""; i.focus(); } } },
      polje("Tvoja reč", i, "", prva && "Tražiće se posle lozinke, pri svakoj prijavi. Velika i mala slova nisu bitna."), j && polje("Ponovi reč", j), g, b), dugme("Odjavi se", async () => { await S.odjava(); kreni(); })));
    i.focus();
  }
  function ceka() {
    app.replaceChildren(el("main", { class: "ulaz" }, el("h1", { class: "baner b-radionica" }, "Čekaš odobrenje"), el("p", { class: "kod" }, kod(ja.id)), el("p", {}, "Lično reci ovaj kod vlasniku. Kad te odobri, klikni na Proveri."), el("div", { class: "akc" }, dugme("Proveri", () => kreni(true), "gl"), dugme("Odjavi se", async () => { await S.odjava(); kreni(); }))));
  }
  async function kreni(rucno) {
    if (!S.prijavljen()) return ulaz();
    try { ja = await S.ja(); if (!ja) throw Error("Nalog nije nađen."); if (!ja.aktivan) { ceka(); if (rucno) javi("Još nije odobreno."); return; } await ucitaj(); }
    catch (e) { if (!S.prijavljen()) { ulaz(); return javi(e.message); } app.replaceChildren(el("main", { class: "ulaz" }, el("h1", { class: "baner b-radionica" }, "Nije uspelo"), el("p", {}, e.message), el("div", { class: "akc" }, dugme("Probaj ponovo", () => kreni(), "gl"), !S.proba && dugme("Odjavi se", async () => { await S.odjava(); kreni(); })))); }
  }
  kreni();
})();
