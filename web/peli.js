(function (global) {
  "use strict";

  const MEGA_T_METREINA = 50;
  const PIKSELIA_PER_MEGA_T = 45;
  const VAKIO_PITUUS = 2000;
  const MIN_PITUUS = 1400;
  const MAX_NAKYVAT_VIHOLLISET = 50;
  const VAKIO_VIHOLLISMAARA = 5;
  const VAKIO_BOS_HP = 3;
  const VAKIO_PANKKI_RAHA = 3000;

  const MAA_VARIT = [
    [/hiekka|aavikko|dyyni/i, ["#d9b24a", "#b8912f"]],
    [/kuu|kuun/i, ["#b5b5bd", "#8f8f99"]],
    [/lumi|jää|napa|talvi/i, ["#e8f4ff", "#bcd6ec"]],
    [/laava|tuli|magma/i, ["#e2521c", "#a5330e"]],
    [/metal|teräs|rauta|robo/i, ["#9aa0a8", "#6c7279"]],
    [/ruoho|metsä|niitty|viidakko/i, ["#4fa34f", "#357a35"]],
    [/vesi|meri|järvi|allas/i, ["#2f7fd1", "#215a96"]],
    [/kivi|vuori|luola|kallio/i, ["#7d7368", "#564e46"]],
  ];
  const MAA_OLETUS = ["#8a5a2b", "#653f1d"];

  const ILMA_VARIT = [
    [/myrsky|ukkos|pilvi.*tumm|synkk/i, ["#3a4252", "#1f2430"]],
    [/täh[dt]|avaruus|galaks|planeet/i, ["#0b0b2a", "#05051a"]],
    [/yö|pimeä|ilta/i, ["#1b2144", "#0c0f24"]],
    [/auringonlasku|punertav|ilta rusko/i, ["#ff8a5b", "#c65b7c"]],
    [/pilvi|utu|sumu/i, ["#9fb8d0", "#c9d9e8"]],
    [/hiekka myrsk|pöly/i, ["#c9a44b", "#9c7c33"]],
  ];
  const ILMA_OLETUS = ["#7ec0ee", "#bfe3ff"];

  function etsiVari(teksti, taulukko, oletus) {
    if (teksti) for (const [re, varit] of taulukko) if (re.test(teksti)) return varit;
    return oletus;
  }

  const MAA_KORKEUS = 70;

  function rakennaTasoData(taso, nkorkeus) {
    const H = nkorkeus;
    const koko = taso.koko || null;
    const pituus = Math.max(
      MIN_PITUUS,
      Math.round((koko || VAKIO_PITUUS / PIKSELIA_PER_MEGA_T) * PIKSELIA_PER_MEGA_T)
    );
    const kentta = taso.kentta || {};
    const maa = etsiVari(kentta.maa, MAA_VARIT, MAA_OLETUS);
    const ilma = etsiVari(kentta.ilma, ILMA_VARIT, ILMA_OLETUS);

    const onBos = !!taso.bos;
    const bosHp = onBos ? (taso.kestavyys || VAKIO_BOS_HP) : 0;

    let maara = 0;
    if (taso.viholliset) maara = taso.maara !== null && taso.maara !== undefined ? taso.maara : VAKIO_VIHOLLISMAARA;
    const nakyvat = Math.min(maara, MAX_NAKYVAT_VIHOLLISET);
    const alku = 420;
    const loppu = pituus - (onBos ? 520 : 220);
    const viholliset = [];
    if (nakyvat > 0 && loppu > alku) {
      const vali = (loppu - alku) / nakyvat;
      for (let i = 0; i < nakyvat; i++) viholliset.push(Math.round(alku + vali * (i + 0.5)));
    }

    const pankkiLista = taso.pankit || [];
    const pankit = [];
    const palku = 320;
    const ploppu = pituus - (onBos ? 440 : 180);
    pankkiLista.forEach((p, i) => {
      const x = pankkiLista.length === 1
        ? Math.round((palku + ploppu) / 2)
        : Math.round(palku + ((ploppu - palku) / (pankkiLista.length + 1)) * (i + 1));
      pankit.push({
        nimi: p.nimi,
        raha: p.raha !== null && p.raha !== undefined ? p.raha : VAKIO_PANKKI_RAHA,
        x,
        y: H - MAA_KORKEUS - 72,
        w: 70,
        h: 72,
        ryostetty: false,
      });
    });

    return {
      numero: taso.numero,
      nimi: taso.nimi || `Taso ${taso.numero}`,
      pituus,
      metrit: (koko || 0) * MEGA_T_METREINA,
      viholliset,
      vihollisMaara: maara,
      bosHp,
      maa: maa[0],
      maaTumma: maa[1],
      ilma: ilma[0],
      ilmaVaalea: ilma[1],
      maaTeksti: kentta.maa || "",
      ilmaTeksti: kentta.ilma || "",
      kuvaus: kentta.kuvaus || "",
      pankit,
    };
  }

  function rakennaPeliData(peli, nkorkeus) {
    const H = nkorkeus || 480;
    const tasot = peli.tasot.slice().sort((a, b) => a.numero - b.numero).map((t) => rakennaTasoData(t, H));
    return { nimi: peli.nimi || "AA peli", tasot };
  }

  // ---------------- Engine ----------------

  const G = 2000, HYPPY_V = 760, NOPEUS = 300, PELAAJA_W = 30, PELAAJA_H = 44;

  class Peli {
    constructor(canvas, peliData, kutsut) {
      this.cv = canvas;
      this.ctx = canvas.getContext("2d");
      this.data = peliData;
      this.kutsut = kutsut || {};
      this.W = 0;
      this.H = 0;
      this.tasoIdx = 0;
      this.taso = null;
      this.pelaaja = null;
      this.viholliset = [];
      this.pankit = [];
      this.bos = null;
      this.kamera = 0;
      this.elossa = true;
      this.raha = 0;
      this.nappi = {};
      this.kuplat = [];
      this.edellinen = 0;
      this.pysaytetty = false;
      this.viesti = null; // {otsikko, teksti, nappi, toiminto}
      this._sidotutNapit = null;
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

    _lisaaKuuntelija(el, tyyppi, fn, opts) {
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
        ArrowUp: "hyppy", KeyW: "hyppy", Space: "hyppy",
      };
      const kirjoittaa = (e) => {
        const t = e.target;
        return t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName));
      };
      const alas = (e) => {
        if (kirjoittaa(e)) return;
        if (kartta[e.code]) { this.nappi[kartta[e.code]] = true; this._keskeytaAuto(); e.preventDefault(); }
      };
      const ylos = (e) => {
        if (kirjoittaa(e)) return;
        if (kartta[e.code]) { this.nappi[kartta[e.code]] = false; e.preventDefault(); }
      };
      this._lisaaKuuntelija(window, "keydown", alas);
      this._lisaaKuuntelija(window, "keyup", ylos);
      this._lisaaKuuntelija(window, "focusin", (e) => {
        if (kirjoittaa(e)) { this.nappi.vasen = this.nappi.oikea = this.nappi.hyppy = false; }
      });
      this._lisaaKuuntelija(window, "resize", () => this._mitoita());

      const napit = this.kutsut.kosketusNapit || [];
      for (const el of napit) {
        const n = el.dataset.nap;
        const d = (e) => { this.nappi[n] = true; this._keskeytaAuto(); e.preventDefault(); };
        const u = (e) => { this.nappi[n] = false; e.preventDefault(); };
        this._lisaaKuuntelija(el, "touchstart", d, { passive: false });
        this._lisaaKuuntelija(el, "touchend", u);
        this._lisaaKuuntelija(el, "mousedown", d);
        this._lisaaKuuntelija(el, "mouseup", u);
        this._lisaaKuuntelija(el, "mouseleave", u);
      }
    }

    _keskeytaAuto() {
      if (this.pelaaja) this.pelaaja.autoKohde = null;
    }

    lataaTaso(i) {
      this.taso = this.data.tasot[i];
      this.tasoIdx = i;
      this.kamera = 0;
      this.elossa = true;
      this.kuplat = [];
      this.pelaaja = {
        x: 60, y: this.H - MAA_KORKEUS - PELAAJA_H, vx: 0, vy: 0,
        maassa: false, hp: 3, suunta: 1, kuolematon: 0, autoKohde: null,
      };
      this.viholliset = this.taso.viholliset.map((x) => ({
        x, y: this.H - MAA_KORKEUS - 34, w: 32, h: 34,
        vx: 55 * (Math.random() < 0.5 ? -1 : 1), koti: x, elossa: true,
      }));
      this.pankit = this.taso.pankit.map((p) => Object.assign({}, p, {
        y: this.H - MAA_KORKEUS - p.h,
      }));
      this.bos = this.taso.bosHp > 0
        ? { x: this.taso.pituus - 160, y: this.H - MAA_KORKEUS - 80, w: 64, h: 80,
            hp: this.taso.bosHp, maxHp: this.taso.bosHp, vx: -70, osui: 0 }
        : null;
      this._paivitaTila();
    }

    _paivitaTila() {
      if (this.kutsut.onState) {
        const vih = this.viholliset.filter((v) => v.elossa).length;
        this.kutsut.onState({
          hp: Math.max(0, this.pelaaja ? this.pelaaja.hp : 0),
          raha: this.raha,
          taso: this.taso ? this.taso.numero : 0,
          tasoNimi: this.taso ? this.taso.nimi : "",
          tasoMaara: this.data.tasot.length,
          viholliset: vih,
          vihollisMaara: this.taso ? this.taso.vihollisMaara : 0,
          bos: this.bos ? Math.max(0, this.bos.hp) : null,
          bosMax: this.bos ? this.bos.maxHp : null,
        });
      }
    }

    nayta(otsikko, teksti, nappi, toiminto) {
      this.viesti = { otsikko, teksti, nappi, toiminto };
      this.pysaytetty = true;
      if (this.kutsut.onViesti) this.kutsut.onViesti(this.viesti);
    }

    piilota() {
      this.viesti = null;
      this.pysaytetty = false;
      if (this.kutsut.onViesti) this.kutsut.onViesti(null);
    }

    nappiPainettu() {
      if (this.viesti && this.viesti.toiminto) this.viesti.toiminto();
    }

    alkuteksti() {
      const t = this.data.tasot[0];
      const osat = [t.kuvaus, t.maaTeksti && "maa: " + t.maaTeksti, t.ilmaTeksti && "ilma: " + t.ilmaTeksti].filter(Boolean);
      const kuvaus = osat.join(" · ");
      this.nayta(
        this.data.nimi,
        `Tasoja: ${this.data.tasot.length}` + (kuvaus ? "\n" + kuvaus : ""),
        "Aloita peli",
        () => { this.piilota(); this.lataaTaso(0); }
      );
    }

    _osuu(a, b) {
      const aw = a.w || PELAAJA_W, ah = a.h || PELAAJA_H;
      return a.x < b.x + b.w && a.x + aw > b.x && a.y < b.y + b.h && a.y + ah > b.y;
    }

    _paivita(dt) {
      if (!this.elossa) return;
      const p = this.pelaaja;

      let suunta = (this.nappi.oikea ? 1 : 0) - (this.nappi.vasen ? 1 : 0);
      if (suunta === 0 && p.autoKohde !== null) {
        const ero = p.autoKohde - (p.x + PELAAJA_W / 2);
        if (Math.abs(ero) <= 6) { p.autoKohde = null; suunta = 0; }
        else suunta = ero > 0 ? 1 : -1;
      }
      p.vx = suunta * NOPEUS;
      if (suunta) p.suunta = suunta;
      if (this.nappi.hyppy && p.maassa) { p.vy = -HYPPY_V; p.maassa = false; }

      p.vy += G * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < 0) p.x = 0;
      if (p.x > this.taso.pituus - PELAAJA_W) p.x = this.taso.pituus - PELAAJA_W;
      const lattia = this.H - MAA_KORKEUS - PELAAJA_H;
      if (p.y >= lattia) { p.y = lattia; p.vy = 0; p.maassa = true; }
      if (p.kuolematon > 0) p.kuolematon -= dt;

      for (const v of this.viholliset) {
        if (!v.elossa) continue;
        v.x += v.vx * dt;
        if (Math.abs(v.x - v.koti) > 90) v.vx *= -1;
        if (this._osuu(p, v)) {
          if (p.vy > 0 && p.y + PELAAJA_H - p.vy * dt <= v.y + 10) {
            v.elossa = false; p.vy = -HYPPY_V * 0.6; this._paivitaTila();
          } else this._vahingoita();
        }
      }

      if (this.bos && this.bos.hp > 0) {
        const b = this.bos;
        b.x += b.vx * dt;
        if (b.x < this.taso.pituus - 340 || b.x > this.taso.pituus - 90) b.vx *= -1;
        if (b.osui > 0) b.osui -= dt;
        if (this._osuu(p, b)) {
          if (p.vy > 0 && p.y + PELAAJA_H - p.vy * dt <= b.y + 20) {
            if (b.osui <= 0) { b.hp--; b.osui = 0.5; this._paivitaTila(); }
            p.vy = -HYPPY_V * 0.7;
          } else this._vahingoita();
        }
      }

      const bosElossa = this.bos && this.bos.hp > 0;
      const vihElossa = this.viholliset.some((v) => v.elossa);
      if (!bosElossa && (this.bos || !vihElossa) && p.x > this.taso.pituus - 120) this._voitaTaso();

      const tavoite = p.x - this.W * 0.35;
      this.kamera += (Math.max(0, Math.min(tavoite, this.taso.pituus - this.W)) - this.kamera) * Math.min(1, dt * 8);
      if (this.kamera < 0) this.kamera = 0;

      for (const k of this.kuplat) k.aika -= dt;
      this.kuplat = this.kuplat.filter((k) => k.aika > 0);
    }

    _vahingoita() {
      const p = this.pelaaja;
      if (p.kuolematon > 0) return;
      p.hp--;
      p.kuolematon = 1.2;
      p.vy = -HYPPY_V * 0.5;
      p.vx = -p.suunta * 260;
      p.autoKohde = null;
      this._paivitaTila();
      if (p.hp <= 0) this._haviaTaso();
    }

    _haviaTaso() {
      this.elossa = false;
      this.nayta("Peli ohi", `Aku hävisi tasolla ${this.taso.numero}.`, "Yritä uudelleen",
        () => { this.piilota(); this.lataaTaso(this.tasoIdx); });
    }

    _voitaTaso() {
      this.elossa = false;
      if (this.tasoIdx + 1 < this.data.tasot.length) {
        this.nayta(`Taso ${this.taso.numero} läpäisty!`,
          `Seuraavaksi: ${this.data.tasot[this.tasoIdx + 1].nimi}.\nRaha: ${this.raha}`,
          "Seuraava taso", () => { this.piilota(); this.lataaTaso(this.tasoIdx + 1); });
      } else {
        this.nayta("Voitit pelin! 🏆",
          `Läpäisit pelin ${this.data.nimi}.\nRahaa kerätty: ${this.raha}. Hyvin coodattu!`,
          "Pelaa alusta", () => { this.piilota(); this.raha = 0; this._paivitaTila(); this.lataaTaso(0); });
      }
    }

    // ---------- drawing ----------
    _suorakaide(x, y, w, h, vari) {
      this.ctx.fillStyle = vari;
      this.ctx.fillRect(Math.round(x), Math.round(y), w, h);
    }

    _piirra() {
      const ctx = this.ctx, taso = this.taso;
      const grd = ctx.createLinearGradient(0, 0, 0, this.H);
      grd.addColorStop(0, taso.ilma);
      grd.addColorStop(1, taso.ilmaVaalea);
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, this.W, this.H);

      ctx.save();
      ctx.translate(-Math.round(this.kamera), 0);

      ctx.globalAlpha = 0.5;
      for (let i = 0; i < taso.pituus; i += 260) {
        this._suorakaide(i + 40, this.H - MAA_KORKEUS - 120, 150, 120, taso.maaTumma);
      }
      ctx.globalAlpha = 1;

      this._suorakaide(0, this.H - MAA_KORKEUS, taso.pituus, MAA_KORKEUS, taso.maa);
      this._suorakaide(0, this.H - MAA_KORKEUS, taso.pituus, 8, taso.maaTumma);

      // banks
      for (const pankki of this.pankit) {
        const pal = this.H - MAA_KORKEUS;
        this._suorakaide(pankki.x, pankki.y, pankki.w, pankki.h, pankki.ryostetty ? "#5b6472" : "#c9b06b");
        this._suorakaide(pankki.x - 6, pankki.y, pankki.w + 12, 10, pankki.ryostetty ? "#444b57" : "#8a7430");
        ctx.fillStyle = pankki.ryostetty ? "#2b3038" : "#7a6322";
        for (let c = 0; c < 4; c++) this._suorakaide(pankki.x + 8 + c * 15, pankki.y + 14, 8, pankki.h - 24, pankki.ryostetty ? "#2b3038" : "#7a6322");
        ctx.fillStyle = "#1a1d26";
        ctx.font = "bold 20px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(pankki.ryostetty ? "—" : "€", pankki.x + pankki.w / 2, pankki.y - 8);
        ctx.font = "11px system-ui, sans-serif";
        ctx.fillStyle = "rgba(255,255,255,.85)";
        ctx.fillText(pankki.nimi, pankki.x + pankki.w / 2, pal + 20);
        ctx.textAlign = "left";
      }

      // flag
      ctx.fillStyle = "#ffe27a";
      ctx.fillRect(taso.pituus - 60, this.H - MAA_KORKEUS - 110, 6, 110);
      ctx.fillStyle = "#ff5a7a";
      ctx.beginPath();
      ctx.moveTo(taso.pituus - 54, this.H - MAA_KORKEUS - 110);
      ctx.lineTo(taso.pituus - 20, this.H - MAA_KORKEUS - 95);
      ctx.lineTo(taso.pituus - 54, this.H - MAA_KORKEUS - 80);
      ctx.closePath();
      ctx.fill();

      for (const v of this.viholliset) {
        if (!v.elossa) continue;
        this._suorakaide(v.x, v.y, v.w, v.h, "#c0392b");
        ctx.fillStyle = "#fff";
        ctx.fillRect(v.x + 6, v.y + 8, 6, 6);
        ctx.fillRect(v.x + 20, v.y + 8, 6, 6);
      }

      if (this.bos && this.bos.hp > 0) {
        const b = this.bos;
        this._suorakaide(b.x, b.y, b.w, b.h, b.osui > 0 ? "#ff8a3a" : "#7d2fb8");
        ctx.fillStyle = "#fff";
        ctx.fillRect(b.x + 12, b.y + 18, 12, 10);
        ctx.fillRect(b.x + 40, b.y + 18, 12, 10);
        ctx.fillStyle = "#1a1030";
        ctx.fillRect(b.x + 16, b.y + 46, 32, 8);
      }

      const p = this.pelaaja;
      if (!(p.kuolematon > 0 && Math.floor(p.kuolematon * 12) % 2)) {
        this._suorakaide(p.x, p.y, PELAAJA_W, PELAAJA_H, "#2e74c9");
        this._suorakaide(p.x + 3, p.y - 10, PELAAJA_W - 6, 14, "#f2c14e");
        ctx.fillStyle = "#1a3a66";
        const sx = p.suunta > 0 ? p.x + PELAAJA_W - 9 : p.x + 3;
        ctx.fillRect(sx, p.y + 8, 6, 6);
      }

      // speech bubbles
      ctx.font = "13px system-ui, sans-serif";
      ctx.textAlign = "center";
      for (const k of this.kuplat) {
        const w = ctx.measureText(k.teksti).width + 18;
        const bx = p.x + PELAAJA_W / 2;
        const by = p.y - 26 - 14 * (k.rivi || 0);
        ctx.fillStyle = "rgba(255,255,255,.92)";
        this._pyoristettu(bx - w / 2, by - 16, w, 22, 6);
        ctx.fill();
        ctx.fillStyle = "#13203a";
        ctx.fillText(k.teksti, bx, by);
      }
      ctx.textAlign = "left";

      ctx.restore();
    }

    _pyoristettu(x, y, w, h, r) {
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    _silmukka(t) {
      const dt = Math.min(0.033, (t - this.edellinen) / 1000 || 0);
      this.edellinen = t;
      if (!this.pysaytetty) this._paivita(dt);
      if (this.taso) this._piirra();
      this._raf = requestAnimationFrame((ts) => this._silmukka(ts));
    }

    // ---------- live aa-coodi API ----------
    api() {
      const self = this;
      return {
        kavele(kohde, loputon) {
          if (!self.pelaaja) return "ei voi liikkua nyt.";
          const k = (kohde || "").toLowerCase();
          if (/vasen|vasemma/.test(k)) { self.pelaaja.autoKohde = null; self.nappi.vasen = true; self.nappi.oikea = false; return "kävelee vasemmalle."; }
          if (/oikea|oikealle/.test(k)) { self.nappi.oikea = true; self.nappi.vasen = false; self.pelaaja.autoKohde = null; return "kävelee oikealle."; }
          self.nappi.vasen = self.nappi.oikea = false;
          if (/pank/.test(k) || self._pankkiNimella(kohde)) {
            const pankki = self._pankkiNimella(kohde) || self._lahinPankki();
            if (!pankki) return "täällä ei ole pankkia.";
            self.pelaaja.autoKohde = pankki.x + pankki.w / 2;
            return `kävelee pankille '${pankki.nimi}'.`;
          }
          if (/maali|lippu|loppu/.test(k)) {
            self.pelaaja.autoKohde = self.taso.pituus - 60;
            return "kävelee maaliin.";
          }
          if (/tänne|keskel/.test(k)) {
            self.pelaaja.autoKohde = self.kamera + self.W / 2;
            return "kävelee tänne.";
          }
          const n = k.match(/-?\d+/);
          if (n) { self.pelaaja.autoKohde = Math.max(0, Math.min(self.taso.pituus, parseInt(n[0], 10))); return `kävelee kohtaan ${n[0]}.`; }
          return "en tiedä minne (kokeile: pankille, oikealle, vasemmalle, maaliin).";
        },
        seis() { if (self.pelaaja) self.pelaaja.autoKohde = null; self.nappi.vasen = self.nappi.oikea = false; },
        hyppaa() { if (self.pelaaja && self.pelaaja.maassa) { self.pelaaja.vy = -HYPPY_V; self.pelaaja.maassa = false; } },
        sano(teksti) {
          const rivit = (teksti || "").match(/.{1,22}(\s|$)/g) || [teksti || ""];
          rivit.reverse().forEach((r, i) => self.kuplat.push({ teksti: r.trim(), aika: 3, rivi: i }));
        },
        loydaPankki(nimi) { return self._pankkiNimella(nimi); },
        ryostaPankki(nimi) {
          if (!self.pankit.length) return { ok: false, syy: "täällä ei ole pankkia." };
          const pankki = self._pankkiNimella(nimi) || self._lahinPankki();
          if (!pankki) return { ok: false, syy: `ei sellaista pankkia kuin '${nimi}'.` };
          if (pankki.ryostetty) return { ok: false, syy: `pankki '${pankki.nimi}' on jo ryöstetty.` };
          const p = self.pelaaja;
          const etaisyys = Math.abs((p.x + PELAAJA_W / 2) - (pankki.x + pankki.w / 2));
          if (etaisyys > 80) return { ok: false, syy: `mene ensin pankille '${pankki.nimi}' (kävele pankille).` };
          pankki.ryostetty = true;
          self.raha += pankki.raha;
          self._paivitaTila();
          self.api().sano(`+${pankki.raha} €!`);
          return { ok: true, summa: pankki.raha, nimi: pankki.nimi };
        },
      };
    }

    _pankkiNimella(nimi) {
      if (!nimi) return null;
      const AA = global.AA;
      const puhdas = nimi.replace(/^.*hkr\s*-\s*/i, "").replace(/[.:].*$/, "").trim();
      for (const p of this.pankit) {
        if (AA && AA.samaaLaitetta(puhdas, p.nimi)) return p;
        if (p.nimi.toLowerCase().includes(puhdas.toLowerCase()) && puhdas.length >= 3) return p;
      }
      return null;
    }

    _lahinPankki() {
      const elava = this.pankit.filter((p) => !p.ryostetty);
      const lista = elava.length ? elava : this.pankit;
      if (!lista.length) return null;
      const px = this.pelaaja.x + PELAAJA_W / 2;
      return lista.slice().sort((a, b) => Math.abs(a.x - px) - Math.abs(b.x - px))[0];
    }
  }

  const PELI = { Peli, rakennaPeliData, rakennaTasoData, MEGA_T_METREINA };
  if (typeof module !== "undefined" && module.exports) module.exports = PELI;
  global.PELI = PELI;
})(typeof window !== "undefined" ? window : globalThis);
