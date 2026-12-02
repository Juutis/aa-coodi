(function (global) {
  "use strict";

  const MEGA_T_METREINA = 50;
  const VAKIO_VIHOLLISMAARA = 5;
  const VAKIO_BOS_HP = 6;
  const VAKIO_VIHOLLIS_HP = 2;
  const VAKIO_PANKKI_RAHA = 3000;
  const MAX_NAKYVAT_VIHOLLISET = 40;

  const MAA_VARIT = [
    [/hiekka|aavikko|dyyni/i, ["#d9b24a", "#c49a34"]],
    [/kuu|kuun/i, ["#9a9aa6", "#7c7c88"]],
    [/lumi|jää|napa|talvi/i, ["#dce9f5", "#b9cde0"]],
    [/laava|tuli|magma/i, ["#8a3320", "#5f2013"]],
    [/metal|teräs|rauta|robo|laituri/i, ["#8a919b", "#6c727b"]],
    [/ruoho|metsä|niitty|viidakko|puisto/i, ["#4e9a4e", "#3d7d3d"]],
    [/vesi|meri|järvi|allas|satama/i, ["#3a7bbf", "#2c5f94"]],
    [/kivi|vuori|luola|kallio|holvi/i, ["#8a7f72", "#6a6056"]],
  ];
  const MAA_OLETUS = ["#7a9a5a", "#5f7d45"];

  const ILMA_VARIT = [
    [/myrsky|ukkos|synkk/i, ["#39414f"]],
    [/täh[dt]|avaruus|galaks|planeet/i, ["#141437"]],
    [/yö|pimeä|ilta/i, ["#1b2144"]],
    [/laava|savu|tuli/i, ["#3a1a12"]],
    [/pilvi|utu|sumu/i, ["#43506a"]],
  ];
  const ILMA_OLETUS = ["#223055"];

  function etsiVari(teksti, taulukko, oletus) {
    if (teksti) for (const [re, varit] of taulukko) if (re.test(teksti)) return varit;
    return oletus;
  }

  const ASEET = [
    { avain: "nyrkki", nimi: "Nyrkit", kuvaus: "Ilmaiset perusnyrkit. Lyhyt kantama.", hinta: 0, tyyppi: "lahi", vahinko: 1, kantama: 34, jaahty: 0.35 },
    { avain: "keppi", nimi: "Roope-sedän kävelykeppi", kuvaus: "Klassinen keppi-isku läheltä.", hinta: 400, tyyppi: "lahi", vahinko: 2, kantama: 48, jaahty: 0.30 },
    { avain: "kolikkolinko", nimi: "Kolikkolinko", kuvaus: "Singahuttaa kolikoita kauas.", hinta: 1200, tyyppi: "ammus", vahinko: 2, kantama: 480, nopeus: 440, jaahty: 0.28, vari: "#ffd45a" },
    { avain: "dynamiitti", nimi: "Dynamiittitikku", kuvaus: "Heitetty panos, iso vahinko.", hinta: 3000, tyyppi: "ammus", vahinko: 4, kantama: 340, nopeus: 300, jaahty: 0.65, vari: "#ff7a3a" },
    { avain: "ykkoskymppi", nimi: "Maaginen Ykköskymppi", kuvaus: "Roopen onnenkolikko – tuhoisa väläys.", hinta: 12000, tyyppi: "ammus", vahinko: 6, kantama: 600, nopeus: 640, jaahty: 0.45, vari: "#9ff0ff" },
  ];
  const ASE_KARTTA = {};
  for (const a of ASEET) ASE_KARTTA[a.avain] = a;

  function sekoita(lista, i) {
    // pseudo-deterministic jitter so placements vary a little but stay inside bounds
    return lista[i % lista.length];
  }

  function rakennaTasoData(taso) {
    const koko = taso.koko || 30;
    const leveys = Math.max(1000, Math.min(3600, Math.round(koko * 16) + 760));
    const korkeus = Math.max(700, Math.min(2400, Math.round(leveys * 0.66)));
    const kentta = taso.kentta || {};
    const maa = etsiVari(kentta.maa, MAA_VARIT, MAA_OLETUS);
    const ilma = etsiVari(kentta.ilma, ILMA_VARIT, ILMA_OLETUS);

    const onBos = !!taso.bos;
    const bosHp = onBos ? (taso.kestavyys || VAKIO_BOS_HP) : 0;

    const alkuX = 90, alkuY = Math.round(korkeus / 2);
    const portti = { x: leveys - 150, y: Math.round(korkeus / 2) - 50, w: 70, h: 100 };

    let maara = 0;
    if (taso.viholliset) maara = taso.maara !== null && taso.maara !== undefined ? taso.maara : VAKIO_VIHOLLISMAARA;
    const nakyvat = Math.min(maara, MAX_NAKYVAT_VIHOLLISET);
    const viholliset = [];
    for (let i = 0; i < nakyvat; i++) {
      const t = (i + 1) / (nakyvat + 1);
      const x = Math.round(leveys * (0.22 + 0.56 * t));
      const y = Math.round(korkeus * (0.2 + 0.6 * ((i * 0.37 + 0.13) % 1)));
      viholliset.push({ x, y, hp: VAKIO_VIHOLLIS_HP });
    }

    function asetaRakennukset(lista, w, h) {
      const ulos = [];
      const n = lista.length;
      lista.forEach((r, i) => {
        const t = n === 1 ? 0.5 : (i + 1) / (n + 1);
        const x = Math.round(leveys * (0.28 + 0.44 * t));
        const y = Math.round(korkeus * (0.25 + 0.5 * ((i * 0.5 + 0.2) % 1)));
        ulos.push(Object.assign({}, r, { x: x - w / 2, y: y - h / 2, w, h }));
      });
      return ulos;
    }

    const pankit = asetaRakennukset(
      (taso.pankit || []).map((p) => ({
        nimi: p.nimi, raha: p.raha !== null && p.raha !== undefined ? p.raha : VAKIO_PANKKI_RAHA, ryostetty: false,
      })), 74, 58
    );
    const kaupat = asetaRakennukset((taso.kaupat || []).map((k) => ({ nimi: k.nimi })), 74, 58);

    // keep banks and shops from stacking: nudge shops down a little
    kaupat.forEach((k) => { k.y = Math.min(korkeus - 90, k.y + 70); });

    return {
      numero: taso.numero,
      nimi: taso.nimi || `Taso ${taso.numero}`,
      leveys, korkeus,
      metrit: (taso.koko || 0) * MEGA_T_METREINA,
      alkuX, alkuY, portti,
      viholliset, vihollisMaara: maara, bosHp,
      pankit, kaupat,
      maa: maa[0], maaTumma: maa[1],
      ilma: ilma[0],
      maaTeksti: kentta.maa || "", ilmaTeksti: kentta.ilma || "", kuvaus: kentta.kuvaus || "",
    };
  }

  function rakennaPeliData(peli) {
    const tasot = peli.tasot.slice().sort((a, b) => a.numero - b.numero).map(rakennaTasoData);
    return { nimi: peli.nimi || "AA peli", tasot };
  }

  // ---------------- Engine ----------------

  const NOPEUS = 175, PELAAJA_R = 15, VIHU_R = 16, OSUMA_JAAHTY = 1.0;

  class Peli {
    constructor(canvas, peliData, kutsut) {
      this.cv = canvas;
      this.ctx = canvas.getContext("2d");
      this.data = peliData;
      this.kutsut = kutsut || {};
      this.W = this.H = 0;
      this.tasoIdx = 0;
      this.taso = null;
      this.pelaaja = null;
      this.viholliset = [];
      this.pankit = [];
      this.kaupat = [];
      this.ammukset = [];
      this.bos = null;
      this.kamX = 0; this.kamY = 0;
      this.elossa = true;
      this.raha = 0;
      this.omistetut = new Set(["nyrkki"]);
      this.ase = "nyrkki";
      this.nappi = {};
      this.kuplat = [];
      this.edellinen = 0;
      this.pysaytetty = false;
      this.viesti = null;
      this.kauppaAuki = null;
      this._kuuntelijat = [];
      this._raf = null;
      this._mitoita();
      this._kiinnitaInput();
      this.lataaTaso(0);
      this.alkuteksti();
      this._raf = requestAnimationFrame((t) => this._silmukka(t));
    }

    tuhoa() {
      if (this._raf) cancelAnimationFrame(this._raf);
      for (const [el, tyyppi, fn] of this._kuuntelijat) el.removeEventListener(tyyppi, fn);
      this._kuuntelijat = [];
    }

    _lisaa(el, tyyppi, fn, opts) {
      el.addEventListener(tyyppi, fn, opts);
      this._kuuntelijat.push([el, tyyppi, fn]);
    }

    _mitoita() {
      const r = this.cv.getBoundingClientRect();
      this.W = this.cv.width = Math.max(320, Math.floor(r.width));
      this.H = this.cv.height = Math.max(240, Math.floor(r.height));
    }

    _kiinnitaInput() {
      const kartta = {
        ArrowLeft: "vasen", KeyA: "vasen", ArrowRight: "oikea", KeyD: "oikea",
        ArrowUp: "ylos", KeyW: "ylos", ArrowDown: "alas", KeyS: "alas",
        Space: "isku", KeyJ: "isku",
      };
      const kirjoittaa = (e) => {
        const t = e.target;
        return t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName));
      };
      const alas = (e) => {
        if (kirjoittaa(e)) return;
        if (e.code === "KeyE") { this._interaktio(); e.preventDefault(); return; }
        if (kartta[e.code]) {
          if (kartta[e.code] === "isku") this.iske();
          else { this.nappi[kartta[e.code]] = true; this._keskeytaAuto(); }
          e.preventDefault();
        }
      };
      const ylos = (e) => {
        if (kirjoittaa(e)) return;
        if (kartta[e.code] && kartta[e.code] !== "isku") { this.nappi[kartta[e.code]] = false; e.preventDefault(); }
      };
      this._lisaa(window, "keydown", alas);
      this._lisaa(window, "keyup", ylos);
      this._lisaa(window, "focusin", (e) => { if (kirjoittaa(e)) this.nappi = {}; });
      this._lisaa(window, "resize", () => this._mitoita());

      for (const el of (this.kutsut.kosketusNapit || [])) {
        const n = el.dataset.nap;
        const d = (e) => {
          if (n === "isku") this.iske();
          else if (n === "kauppa") this._interaktio();
          else { this.nappi[n] = true; this._keskeytaAuto(); }
          e.preventDefault();
        };
        const u = (e) => { if (n !== "isku" && n !== "kauppa") this.nappi[n] = false; e.preventDefault(); };
        this._lisaa(el, "touchstart", d, { passive: false });
        this._lisaa(el, "touchend", u);
        this._lisaa(el, "mousedown", d);
        this._lisaa(el, "mouseup", u);
        this._lisaa(el, "mouseleave", u);
      }
    }

    _keskeytaAuto() { if (this.pelaaja) this.pelaaja.autoKohde = null; }

    lataaTaso(i) {
      this.taso = this.data.tasot[i];
      this.tasoIdx = i;
      this.elossa = true;
      this.kuplat = [];
      this.ammukset = [];
      const t = this.taso;
      this.pelaaja = {
        x: t.alkuX, y: t.alkuY, hp: 3, suuntaX: 1, suuntaY: 0,
        osumaton: 0, autoKohde: null, iskuAika: 0, jaahty: 0,
      };
      this.viholliset = t.viholliset.map((v) => ({
        x: v.x, y: v.y, kotiX: v.x, kotiY: v.y, hp: v.hp, maxHp: v.hp,
        vx: 0, vy: 0, osui: 0, elossa: true,
      }));
      this.pankit = t.pankit.map((p) => Object.assign({}, p));
      this.kaupat = t.kaupat.map((k) => Object.assign({}, k));
      this.bos = t.bosHp > 0
        ? { x: t.portti.x - 120, y: t.portti.y + 10, r: 26, hp: t.bosHp, maxHp: t.bosHp, osui: 0, elossa: true }
        : null;
      this.kamX = this.pelaaja.x - this.W / 2;
      this.kamY = this.pelaaja.y - this.H / 2;
      this._paivitaTila();
    }

    _paivitaTila() {
      if (!this.kutsut.onState) return;
      const vih = this.viholliset.filter((v) => v.elossa).length + (this.bos && this.bos.elossa ? 1 : 0);
      const ase = ASE_KARTTA[this.ase];
      this.kutsut.onState({
        hp: Math.max(0, this.pelaaja ? this.pelaaja.hp : 0),
        raha: this.raha,
        taso: this.taso ? this.taso.numero : 0,
        tasoNimi: this.taso ? this.taso.nimi : "",
        tasoMaara: this.data.tasot.length,
        viholliset: vih,
        vihollisMaara: this.taso ? this.taso.vihollisMaara + (this.taso.bosHp > 0 ? 1 : 0) : 0,
        ase: ase ? ase.nimi : "",
        bos: this.bos && this.bos.elossa ? this.bos.hp : null,
        bosMax: this.bos ? this.bos.maxHp : null,
      });
    }

    // ---- overlays ----
    nayta(otsikko, teksti, nappi, toiminto) {
      this.viesti = { otsikko, teksti, nappi, toiminto };
      this.pysaytetty = true;
      if (this.kutsut.onViesti) this.kutsut.onViesti(this.viesti);
    }
    piilota() {
      this.viesti = null;
      if (!this.kauppaAuki) this.pysaytetty = false;
      if (this.kutsut.onViesti) this.kutsut.onViesti(null);
    }
    nappiPainettu() { if (this.viesti && this.viesti.toiminto) this.viesti.toiminto(); }

    alkuteksti() {
      const t = this.data.tasot[0];
      const osat = [t.kuvaus, t.maaTeksti && "maa: " + t.maaTeksti, t.ilmaTeksti && "ilma: " + t.ilmaTeksti].filter(Boolean);
      this.nayta(this.data.nimi,
        `Tasoja: ${this.data.tasot.length}` + (osat.length ? "\n" + osat.join(" · ") : "") +
        "\n\nLiiku: WASD / nuolet · Hyökkää: väli · Kauppa: E",
        "Aloita seikkailu", () => { this.piilota(); this.lataaTaso(0); });
    }

    // ---- shops ----
    _lahinKauppa(maxEt) {
      const p = this.pelaaja;
      let paras = null, pd = Infinity;
      for (const k of this.kaupat) {
        const cx = k.x + k.w / 2, cy = k.y + k.h / 2;
        const d = Math.hypot(cx - p.x, cy - p.y);
        if (d < pd) { pd = d; paras = k; }
      }
      if (maxEt !== undefined && pd > maxEt) return null;
      return paras;
    }

    _interaktio() {
      if (this.kauppaAuki) { this.suljeKauppa(); return; }
      const k = this._lahinKauppa(90);
      if (k) this.avaaKauppa(k);
    }

    avaaKauppa(kauppa) {
      this.kauppaAuki = kauppa;
      this.pysaytetty = true;
      this.nappi = {};
      this._paivitaKauppa();
    }
    suljeKauppa() {
      this.kauppaAuki = null;
      if (!this.viesti) this.pysaytetty = false;
      if (this.kutsut.onKauppa) this.kutsut.onKauppa(null);
    }
    _paivitaKauppa() {
      if (!this.kutsut.onKauppa) return;
      this.kutsut.onKauppa({
        nimi: this.kauppaAuki ? this.kauppaAuki.nimi : "",
        raha: this.raha,
        aseet: ASEET.filter((a) => a.hinta > 0).map((a) => ({
          avain: a.avain, nimi: a.nimi, kuvaus: a.kuvaus, hinta: a.hinta,
          tyyppi: a.tyyppi, vahinko: a.vahinko,
          omistettu: this.omistetut.has(a.avain),
          varattu: this.ase === a.avain,
        })),
      });
    }

    osta(avainTaiNimi) {
      const ase = this._etsiAse(avainTaiNimi);
      if (!ase) return { ok: false, syy: `ei sellaista asetta kuin '${avainTaiNimi}'.` };
      if (ase.hinta <= 0) return { ok: false, syy: "tätä ei myydä." };
      if (this.omistetut.has(ase.avain)) {
        this.ase = ase.avain;
        this._paivitaTila(); this._paivitaKauppa();
        return { ok: true, viesti: `Varustettu: ${ase.nimi}.`, equip: true };
      }
      if (this.raha < ase.hinta) return { ok: false, syy: `ei tarpeeksi rahaa (tarvitaan ${ase.hinta} €, sinulla ${this.raha} €).` };
      this.raha -= ase.hinta;
      this.omistetut.add(ase.avain);
      this.ase = ase.avain;
      this._paivitaTila(); this._paivitaKauppa();
      return { ok: true, viesti: `Ostettu ${ase.nimi} hintaan ${ase.hinta} €! (jäljellä ${this.raha} €)` };
    }

    _etsiAse(nimi) {
      if (!nimi) return null;
      const AA = global.AA;
      const puhdas = String(nimi).trim();
      if (ASE_KARTTA[puhdas.toLowerCase()]) return ASE_KARTTA[puhdas.toLowerCase()];
      for (const a of ASEET) {
        if (AA && AA.samaaLaitetta(puhdas, a.nimi)) return a;
        if (a.nimi.toLowerCase().includes(puhdas.toLowerCase()) && puhdas.length >= 3) return a;
      }
      return null;
    }

    // ---- combat ----
    iske() {
      const p = this.pelaaja;
      if (!this.elossa || this.pysaytetty || p.jaahty > 0) return;
      const ase = ASE_KARTTA[this.ase];
      p.jaahty = ase.jaahty;
      p.iskuAika = 0.18;
      if (ase.tyyppi === "ammus") {
        const pituus = Math.hypot(p.suuntaX, p.suuntaY) || 1;
        this.ammukset.push({
          x: p.x, y: p.y, dx: p.suuntaX / pituus, dy: p.suuntaY / pituus,
          nopeus: ase.nopeus, vahinko: ase.vahinko, kantama: ase.kantama, kuljettu: 0,
          vari: ase.vari || "#fff",
        });
      } else {
        const hx = p.x + p.suuntaX * (ase.kantama * 0.6);
        const hy = p.y + p.suuntaY * (ase.kantama * 0.6);
        this._osumaAlueelle(hx, hy, ase.kantama * 0.7, ase.vahinko);
      }
      return `hyökkää (${ase.nimi}).`;
    }

    _osumaAlueelle(hx, hy, sade, vahinko) {
      for (const v of this.viholliset) {
        if (v.elossa && Math.hypot(v.x - hx, v.y - hy) <= sade + VIHU_R) this._vahingoitaVihua(v, vahinko, hx, hy);
      }
      if (this.bos && this.bos.elossa && Math.hypot(this.bos.x - hx, this.bos.y - hy) <= sade + this.bos.r) {
        this._vahingoitaBossi(vahinko);
      }
    }

    _vahingoitaVihua(v, vahinko, lx, ly) {
      v.hp -= vahinko;
      v.osui = 0.2;
      const d = Math.hypot(v.x - lx, v.y - ly) || 1;
      v.x += ((v.x - lx) / d) * 10; v.y += ((v.y - ly) / d) * 10;
      if (v.hp <= 0) { v.elossa = false; this._paivitaTila(); }
    }

    _vahingoitaBossi(vahinko) {
      const b = this.bos;
      b.hp -= vahinko;
      b.osui = 0.2;
      if (b.hp <= 0) { b.elossa = false; }
      this._paivitaTila();
    }

    _vahingoita() {
      const p = this.pelaaja;
      if (p.osumaton > 0) return;
      p.hp--;
      p.osumaton = OSUMA_JAAHTY;
      p.autoKohde = null;
      this._paivitaTila();
      if (p.hp <= 0) this._haviaTaso();
    }

    _haviaTaso() {
      this.elossa = false;
      this.nayta("Peli ohi", `Aku kaatui tasolla ${this.taso.numero}.\nRaha säilyy: ${this.raha} €`, "Yritä uudelleen",
        () => { this.piilota(); this.lataaTaso(this.tasoIdx); });
    }

    _voitaTaso() {
      this.elossa = false;
      if (this.tasoIdx + 1 < this.data.tasot.length) {
        this.nayta(`Taso ${this.taso.numero} läpäisty!`,
          `Seuraavaksi: ${this.data.tasot[this.tasoIdx + 1].nimi}.\nRaha: ${this.raha} €`,
          "Seuraava taso", () => { this.piilota(); this.lataaTaso(this.tasoIdx + 1); });
      } else {
        this.nayta("Seikkailu voitettu! 🏆",
          `Läpäisit pelin ${this.data.nimi}.\nRahaa kerätty: ${this.raha} €.`,
          "Pelaa alusta", () => { this.piilota(); this.raha = 0; this.omistetut = new Set(["nyrkki"]); this.ase = "nyrkki"; this.lataaTaso(0); });
      }
    }

    // ---- update ----
    _tormaaRakennuksiin(nx, ny) {
      const r = PELAAJA_R - 2;
      for (const b of this.pankit.concat(this.kaupat)) {
        if (nx + r > b.x && nx - r < b.x + b.w && ny + r > b.y && ny - r < b.y + b.h) return true;
      }
      return false;
    }

    _paivita(dt) {
      if (!this.elossa) return;
      const p = this.pelaaja;
      const t = this.taso;

      let mx = (this.nappi.oikea ? 1 : 0) - (this.nappi.vasen ? 1 : 0);
      let my = (this.nappi.alas ? 1 : 0) - (this.nappi.ylos ? 1 : 0);
      if (mx === 0 && my === 0 && p.autoKohde) {
        const ex = p.autoKohde.x - p.x, ey = p.autoKohde.y - p.y;
        if (Math.hypot(ex, ey) <= 6) p.autoKohde = null;
        else { mx = ex; my = ey; }
      }
      const pituus = Math.hypot(mx, my);
      if (pituus > 0.001) {
        mx /= pituus; my /= pituus;
        p.suuntaX = mx; p.suuntaY = my;
        let nx = p.x + mx * NOPEUS * dt;
        let ny = p.y + my * NOPEUS * dt;
        nx = Math.max(PELAAJA_R, Math.min(t.leveys - PELAAJA_R, nx));
        ny = Math.max(PELAAJA_R, Math.min(t.korkeus - PELAAJA_R, ny));
        if (!this._tormaaRakennuksiin(nx, p.y)) p.x = nx;
        if (!this._tormaaRakennuksiin(p.x, ny)) p.y = ny;
      }
      if (p.osumaton > 0) p.osumaton -= dt;
      if (p.iskuAika > 0) p.iskuAika -= dt;
      if (p.jaahty > 0) p.jaahty -= dt;

      // enemies
      for (const v of this.viholliset) {
        if (!v.elossa) continue;
        if (v.osui > 0) v.osui -= dt;
        const dx = p.x - v.x, dy = p.y - v.y, d = Math.hypot(dx, dy);
        if (d < 260) { v.vx = (dx / d) * 80; v.vy = (dy / d) * 80; }
        else {
          const hx = v.kotiX - v.x, hy = v.kotiY - v.y, hd = Math.hypot(hx, hy) || 1;
          v.vx = hd > 40 ? (hx / hd) * 40 : 0; v.vy = hd > 40 ? (hy / hd) * 40 : 0;
        }
        v.x = Math.max(VIHU_R, Math.min(t.leveys - VIHU_R, v.x + v.vx * dt));
        v.y = Math.max(VIHU_R, Math.min(t.korkeus - VIHU_R, v.y + v.vy * dt));
        if (d < PELAAJA_R + VIHU_R) this._vahingoita();
      }

      // boss
      if (this.bos && this.bos.elossa) {
        const b = this.bos;
        if (b.osui > 0) b.osui -= dt;
        const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
        if (d < 360) { b.x += (dx / d) * 60 * dt; b.y += (dy / d) * 60 * dt; }
        if (d < PELAAJA_R + b.r) this._vahingoita();
      }

      // projectiles
      for (const a of this.ammukset) {
        const askel = a.nopeus * dt;
        a.x += a.dx * askel; a.y += a.dy * askel; a.kuljettu += askel;
        for (const v of this.viholliset) {
          if (v.elossa && Math.hypot(v.x - a.x, v.y - a.y) < VIHU_R + 5) { this._vahingoitaVihua(v, a.vahinko, a.x - a.dx, a.y - a.dy); a.kuollut = true; break; }
        }
        if (!a.kuollut && this.bos && this.bos.elossa && Math.hypot(this.bos.x - a.x, this.bos.y - a.y) < this.bos.r + 5) {
          this._vahingoitaBossi(a.vahinko); a.kuollut = true;
        }
        if (a.kuljettu > a.kantama || a.x < 0 || a.y < 0 || a.x > t.leveys || a.y > t.korkeus) a.kuollut = true;
      }
      this.ammukset = this.ammukset.filter((a) => !a.kuollut);

      // win check
      const bosElossa = this.bos && this.bos.elossa;
      const portilla = p.x > t.portti.x - 10 && p.x < t.portti.x + t.portti.w + 10 &&
                       p.y > t.portti.y - 10 && p.y < t.portti.y + t.portti.h + 10;
      if (!bosElossa && portilla) this._voitaTaso();

      // camera
      this.kamX += ((p.x - this.W / 2) - this.kamX) * Math.min(1, dt * 9);
      this.kamY += ((p.y - this.H / 2) - this.kamY) * Math.min(1, dt * 9);
      this.kamX = Math.max(0, Math.min(t.leveys - this.W, this.kamX));
      this.kamY = Math.max(0, Math.min(t.korkeus - this.H, this.kamY));
      if (t.leveys < this.W) this.kamX = (t.leveys - this.W) / 2;
      if (t.korkeus < this.H) this.kamY = (t.korkeus - this.H) / 2;

      for (const k of this.kuplat) k.aika -= dt;
      this.kuplat = this.kuplat.filter((k) => k.aika > 0);
    }

    // ---- draw ----
    _piirra() {
      const ctx = this.ctx, t = this.taso;
      ctx.fillStyle = t.ilma;
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.save();
      ctx.translate(-Math.round(this.kamX), -Math.round(this.kamY));

      // ground
      ctx.fillStyle = t.maa;
      ctx.fillRect(0, 0, t.leveys, t.korkeus);
      ctx.fillStyle = t.maaTumma;
      const ruutu = 64;
      for (let gx = 0; gx < t.leveys; gx += ruutu) {
        for (let gy = 0; gy < t.korkeus; gy += ruutu) {
          if (((gx / ruutu) + (gy / ruutu)) % 2 === 0) { ctx.globalAlpha = 0.18; ctx.fillRect(gx, gy, ruutu, ruutu); }
        }
      }
      ctx.globalAlpha = 1;
      // border wall
      ctx.strokeStyle = t.maaTumma; ctx.lineWidth = 12;
      ctx.strokeRect(6, 6, t.leveys - 12, t.korkeus - 12);

      this._piirraPortti(t.portti, !(this.bos && this.bos.elossa));
      for (const k of this.kaupat) this._piirraRakennus(k, "#b06a2c", "#7d4a1e", "🛒", k.nimi);
      for (const b of this.pankit) this._piirraRakennus(b, b.ryostetty ? "#5b6472" : "#c9b06b", b.ryostetty ? "#3b414c" : "#8a7430", b.ryostetty ? "—" : "€", b.nimi);

      // depth-sorted actors
      const actors = [];
      for (const v of this.viholliset) if (v.elossa) actors.push({ y: v.y, piir: () => this._piirraVihu(v) });
      if (this.bos && this.bos.elossa) actors.push({ y: this.bos.y, piir: () => this._piirraBossi(this.bos) });
      actors.push({ y: this.pelaaja.y, piir: () => this._piirraPelaaja() });
      actors.sort((a, b) => a.y - b.y);
      for (const a of actors) a.piir();

      for (const a of this.ammukset) {
        ctx.fillStyle = a.vari;
        ctx.beginPath(); ctx.arc(a.x, a.y, 6, 0, 7); ctx.fill();
      }

      this._piirraKuplat();
      ctx.restore();
    }

    _varjo(x, y, r) {
      const ctx = this.ctx;
      ctx.fillStyle = "rgba(0,0,0,.28)";
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.45, 0, 0, 7); ctx.fill();
    }

    _piirraRakennus(b, vari, tumma, merkki, nimi) {
      const ctx = this.ctx;
      const seina = 40;
      this._varjo(b.x + b.w / 2, b.y + b.h, b.w * 0.55);
      ctx.fillStyle = tumma;
      ctx.fillRect(b.x, b.y - seina, b.w, b.h + seina); // body + front face
      ctx.fillStyle = vari;
      ctx.fillRect(b.x, b.y - seina, b.w, b.h); // top/roof face
      ctx.fillStyle = "rgba(0,0,0,.18)";
      ctx.fillRect(b.x, b.y, b.w, seina); // front shade
      ctx.fillStyle = "#1a1d26";
      ctx.font = "20px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(merkki, b.x + b.w / 2, b.y - seina + b.h / 2 + 6);
      ctx.font = "11px system-ui, sans-serif"; ctx.fillStyle = "rgba(255,255,255,.9)";
      ctx.fillText(nimi, b.x + b.w / 2, b.y + b.h + 14);
      ctx.textAlign = "left";
    }

    _piirraPortti(g, auki) {
      const ctx = this.ctx;
      this._varjo(g.x + g.w / 2, g.y + g.h, g.w * 0.6);
      ctx.fillStyle = auki ? "#3b2a52" : "#2a2030";
      ctx.fillRect(g.x, g.y - 20, g.w, g.h + 20);
      ctx.fillStyle = auki ? "#7d4edb" : "#4a4450";
      ctx.fillRect(g.x + 8, g.y - 12, g.w - 16, g.h);
      ctx.fillStyle = "#ffe27a"; ctx.font = "22px system-ui"; ctx.textAlign = "center";
      ctx.fillText(auki ? "➤" : "✖", g.x + g.w / 2, g.y + g.h / 2 + 6);
      ctx.font = "11px system-ui"; ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.fillText(auki ? "Maali" : "Kukista pomo", g.x + g.w / 2, g.y + g.h + 14);
      ctx.textAlign = "left";
    }

    _piirraVihu(v) {
      const ctx = this.ctx;
      this._varjo(v.x, v.y + VIHU_R, VIHU_R);
      ctx.fillStyle = v.osui > 0 ? "#fff" : "#c0392b";
      ctx.fillRect(v.x - VIHU_R, v.y - VIHU_R - 10, VIHU_R * 2, VIHU_R * 2 + 6);
      ctx.fillStyle = "#fff";
      ctx.fillRect(v.x - 8, v.y - 10, 5, 5); ctx.fillRect(v.x + 3, v.y - 10, 5, 5);
      if (v.maxHp > 1) this._hpPalkki(v.x, v.y - VIHU_R - 18, 30, v.hp / v.maxHp, "#ff6b6b");
    }

    _piirraBossi(b) {
      const ctx = this.ctx;
      this._varjo(b.x, b.y + b.r, b.r * 1.1);
      ctx.fillStyle = b.osui > 0 ? "#ffd0a0" : "#7d2fb8";
      ctx.fillRect(b.x - b.r, b.y - b.r - 14, b.r * 2, b.r * 2 + 10);
      ctx.fillStyle = "#fff";
      ctx.fillRect(b.x - 12, b.y - 10, 8, 8); ctx.fillRect(b.x + 4, b.y - 10, 8, 8);
      this._hpPalkki(b.x, b.y - b.r - 24, 60, b.hp / b.maxHp, "#ff7ad0");
    }

    _piirraPelaaja() {
      const ctx = this.ctx, p = this.pelaaja;
      this._varjo(p.x, p.y + PELAAJA_R, PELAAJA_R);
      // melee swing
      if (p.iskuAika > 0 && ASE_KARTTA[this.ase].tyyppi === "lahi") {
        const ase = ASE_KARTTA[this.ase];
        ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, ase.kantama * 0.7, Math.atan2(p.suuntaY, p.suuntaX) - 0.7, Math.atan2(p.suuntaY, p.suuntaX) + 0.7);
        ctx.stroke();
      }
      if (!(p.osumaton > 0 && Math.floor(p.osumaton * 12) % 2)) {
        ctx.fillStyle = "#2e74c9";
        ctx.fillRect(p.x - PELAAJA_R, p.y - PELAAJA_R - 12, PELAAJA_R * 2, PELAAJA_R * 2 + 8);
        ctx.fillStyle = "#f2c14e"; // cap
        ctx.fillRect(p.x - PELAAJA_R + 2, p.y - PELAAJA_R - 20, PELAAJA_R * 2 - 4, 10);
        ctx.fillStyle = "#13203a";
        ctx.fillRect(p.x - 7 + p.suuntaX * 4, p.y - 8, 5, 5);
        ctx.fillRect(p.x + 3 + p.suuntaX * 4, p.y - 8, 5, 5);
      }
    }

    _hpPalkki(cx, y, w, osuus, vari) {
      const ctx = this.ctx;
      ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(cx - w / 2, y, w, 5);
      ctx.fillStyle = vari; ctx.fillRect(cx - w / 2, y, w * Math.max(0, osuus), 5);
    }

    _piirraKuplat() {
      const ctx = this.ctx, p = this.pelaaja;
      ctx.font = "13px system-ui, sans-serif"; ctx.textAlign = "center";
      for (const k of this.kuplat) {
        const w = ctx.measureText(k.teksti).width + 16;
        const by = p.y - PELAAJA_R - 26 - 16 * (k.rivi || 0);
        ctx.fillStyle = "rgba(255,255,255,.92)";
        this._pyoristetty(p.x - w / 2, by - 15, w, 21, 6); ctx.fill();
        ctx.fillStyle = "#13203a"; ctx.fillText(k.teksti, p.x, by);
      }
      ctx.textAlign = "left";
    }

    _pyoristetty(x, y, w, h, r) {
      const ctx = this.ctx;
      ctx.beginPath(); ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    _silmukka(ts) {
      const dt = Math.min(0.033, (ts - this.edellinen) / 1000 || 0);
      this.edellinen = ts;
      if (!this.pysaytetty) this._paivita(dt);
      if (this.taso) this._piirra();
      this._raf = requestAnimationFrame((n) => this._silmukka(n));
    }

    // ---- live aa-coodi API ----
    api() {
      const self = this;
      return {
        kavele(kohde) {
          if (!self.pelaaja) return "ei voi liikkua nyt.";
          const k = String(kohde || "").toLowerCase();
          self.nappi.vasen = self.nappi.oikea = self.nappi.ylos = self.nappi.alas = false;
          const suunnat = [
            [/vasen/, "vasen"], [/oikea|oikealle/, "oikea"], [/ylös|ylos/, "ylos"], [/alas|alaspäin/, "alas"],
          ];
          for (const [re, nap] of suunnat) if (re.test(k)) { self.pelaaja.autoKohde = null; self.nappi[nap] = true; return `kävelee ${nap}.`; }
          if (/pank/.test(k) || self._rakennusNimella(self.pankit, kohde)) {
            const b = self._rakennusNimella(self.pankit, kohde) || self._lahinRakennus(self.pankit.filter((p) => !p.ryostetty)) || self._lahinRakennus(self.pankit);
            if (!b) return "täällä ei ole pankkia.";
            self.pelaaja.autoKohde = self._vierelle(b);
            return `kävelee pankille '${b.nimi}'.`;
          }
          if (/kaupp|ase/.test(k) || self._rakennusNimella(self.kaupat, kohde)) {
            const b = self._rakennusNimella(self.kaupat, kohde) || self._lahinRakennus(self.kaupat);
            if (!b) return "täällä ei ole kauppaa.";
            self.pelaaja.autoKohde = self._vierelle(b);
            return `kävelee kauppaan '${b.nimi}'.`;
          }
          if (/maali|portti|ulos|loppu/.test(k)) {
            const g = self.taso.portti;
            self.pelaaja.autoKohde = { x: g.x + g.w / 2, y: g.y + g.h / 2 };
            return "kävelee maaliin.";
          }
          return "en tiedä minne (kokeile: pankille, kauppaan, maaliin, oikealle).";
        },
        seis() { if (self.pelaaja) self.pelaaja.autoKohde = null; self.nappi = {}; },
        hyokkaa() { return self.iske() || "ei voi hyökätä nyt."; },
        hyppaa() { },
        sano(teksti) {
          const rivit = String(teksti || "").match(/.{1,20}(\s|$)/g) || [String(teksti || "")];
          rivit.reverse().forEach((r, i) => self.kuplat.push({ teksti: r.trim(), aika: 3, rivi: i }));
        },
        osta(nimi) {
          const lahella = self._lahinKauppa(100);
          if (!lahella) return { ok: false, syy: "mene ensin kauppaan (kävele kauppaan)." };
          return self.osta(nimi);
        },
        loydaPankki(nimi) { return self._rakennusNimella(self.pankit, nimi); },
        ryostaPankki(nimi) {
          if (!self.pankit.length) return { ok: false, syy: "täällä ei ole pankkia." };
          const b = self._rakennusNimella(self.pankit, nimi) || self._lahinRakennus(self.pankit.filter((p) => !p.ryostetty)) || self._lahinRakennus(self.pankit);
          if (!b) return { ok: false, syy: `ei sellaista pankkia kuin '${nimi}'.` };
          if (b.ryostetty) return { ok: false, syy: `pankki '${b.nimi}' on jo ryöstetty.` };
          const p = self.pelaaja;
          const d = Math.hypot((b.x + b.w / 2) - p.x, (b.y + b.h / 2) - p.y);
          if (d > 95) return { ok: false, syy: `mene ensin pankille '${b.nimi}' (kävele pankille).` };
          b.ryostetty = true; self.raha += b.raha; self._paivitaTila();
          self.api().sano(`+${b.raha} €!`);
          return { ok: true, summa: b.raha, nimi: b.nimi };
        },
      };
    }

    _vierelle(b) { return { x: b.x + b.w / 2, y: b.y + b.h + 34 }; }

    _lahinRakennus(lista) {
      if (!lista || !lista.length) return null;
      const p = this.pelaaja;
      return lista.slice().sort((a, b) =>
        Math.hypot((a.x + a.w / 2) - p.x, (a.y + a.h / 2) - p.y) -
        Math.hypot((b.x + b.w / 2) - p.x, (b.y + b.h / 2) - p.y))[0];
    }

    _rakennusNimella(lista, nimi) {
      if (!nimi || !lista) return null;
      const AA = global.AA;
      const puhdas = String(nimi).replace(/^.*hkr\s*-\s*/i, "").replace(/[.:].*$/, "").trim();
      for (const b of lista) {
        if (AA && AA.samaaLaitetta(puhdas, b.nimi)) return b;
        if (b.nimi.toLowerCase().includes(puhdas.toLowerCase()) && puhdas.length >= 3) return b;
      }
      return null;
    }
  }

  const PELI = { Peli, rakennaPeliData, rakennaTasoData, ASEET, MEGA_T_METREINA };
  if (typeof module !== "undefined" && module.exports) module.exports = PELI;
  global.PELI = PELI;
})(typeof window !== "undefined" ? window : globalThis);
