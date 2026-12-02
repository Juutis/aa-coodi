(function (global) {
  "use strict";

  class AAVirhe extends Error {}

  const AVAINSANAT = [
    ["OT", "ot\\s*-\\s*yhteys\\b"],
    ["BLU", "blu\\s*-\\s*yhteys\\b"],
    ["USERS", "blu\\s*-\\s*users\\b"],
    ["CR", "cr\\s*-\\s*peli\\b"],
    ["NIMI", "(?:peli\\s+)?name\\b"],
    ["TASO", "taso\\s*(?<taso>\\d+)\\b"],
    ["VIHOLLISET", "viholliset\\s*-\\s*(?<vih>kyllä|ei)(?![\\wäöåÄÖÅ])"],
    ["MAARA", "määrä(?=\\s*:)"],
    ["KOKO", "koko\\s*:?\\s*(?<koko>\\d+)\\s*mega\\s*,\\s*t\\b"],
    ["BOSKESTO", "pää\\s*bos\\s+kestävyys\\b"],
    ["BOS", "pää\\s*bos\\s*-\\s*(?<bos>kyllä|ei)(?![\\wäöåÄÖÅ])"],
    ["KET", "ket(?=\\s*:)"],
    ["PANKKI", "pankki(?=\\s*:)"],
    ["KAUPPA", "kauppa(?=\\s*:)"],
    ["OSTA", "osta(?=\\s*:)"],
    ["RAHA", "raha(?=\\s*:\\s*\\d)"],
    ["MAA", "maa(?=\\s*:)"],
    ["ILMA", "ilma(?=\\s*:)"],
    ["HKR", "hkr\\s*-"],
    ["KV", "kv(?:\\s*,\\s*(?<ka>ka)\\b|(?=\\s*:))"],
    ["SEND", "send(?=\\s*[-:])"],
    ["VA", "va(?:\\s*,\\s*(?<vaka>ka)\\b|(?=\\s*:))"],
    ["CONNECT", "connect\\b"],
    ["VIRUS", "virus(?=\\s*:)"],
    ["VAARA", "vaara\\s*aste\\b"],
  ];

  const LAJIT = AVAINSANAT.map((p) => p[0]);
  const KUVIO = new RegExp(
    "(?<![\\w-])(?:" +
      AVAINSANAT.map(([n, p]) => `(?<${n}>${p})`).join("|") +
      ")",
    "giu"
  );

  const ALOITUKSET = new Set(["OT", "CR", "HKR", "BLU"]);

  const LOPUTON = /\b(?:loputo\w*|loputto\w*|ikuisesti|ikuinen)\b/iu;
  const LIIKE = /\b(?:kävele|kävelee|kulku|kulje|kulkee|liiku|liikkuu|juokse|juoksee|mene|menee|tule|tulee|tuleppas)\b/iu;
  const SEIS = /\b(?:seis|pysähdy|pysähtyy|stop|lopeta)\b/iu;
  const HYPPY = /\b(?:hyppää|hyppaa|hyppy|hyppii|loikkaa)(?![\wäöåÄÖÅ])/iu;
  const HYOKKAA = /\b(?:hyökkää|hyokkaa|lyö|lyo|isku|iske|ammu|ammuu|hakkaa|iskee)(?![\wäöåÄÖÅ])/iu;
  const SANO = /\bsano\w*/iu;
  const TAIVUTETTU = /(?:iin|seen|hin|lle|lta|ltä|ssa|ssä|sta|stä|lla|llä)$/iu;
  const MEGA_T_METREINA = 50;

  function siivoa(teksti) {
    teksti = (teksti || "").split(/\s+/).join(" ").trim();
    return teksti.replace(/^[:\-–\s]+/, "").replace(/[.\s]+$/, "").trim();
  }

  function etsi(re, teksti) {
    const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    g.lastIndex = 0;
    return g.exec(teksti);
  }

  function etsiKaikki(re, teksti) {
    const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    const osumat = [];
    let m;
    while ((m = g.exec(teksti)) !== null) {
      osumat.push(m);
      if (m.index === g.lastIndex) g.lastIndex++;
    }
    return osumat;
  }

  function jasenna(koodi) {
    if (/(?<![\w-])ota\s+yhteys\b/iu.test(koodi)) {
      throw new AAVirhe("Coodi ei ole oikein: kirjoita 'Ot-yhteys', ei 'Ota yhteys'.");
    }
    if (/(?<![\w-])ot\s+yhteys\b/iu.test(koodi)) {
      throw new AAVirhe("Muista viiva Ot- ja yhteys-sanojen välissä: 'Ot-yhteys'.");
    }
    const osumat = etsiKaikki(KUVIO, koodi);
    if (osumat.length === 0) {
      if (koodi.trim()) throw new AAVirhe("Coodista ei löytynyt yhtään AA coodin käskyä.");
      return [];
    }
    const alku = siivoa(koodi.slice(0, osumat[0].index));
    if (alku) throw new AAVirhe(`Tuntematon coodi alussa: '${alku}'`);
    const lauseet = [];
    for (let i = 0; i < osumat.length; i++) {
      const osuma = osumat[i];
      const loppu = i + 1 < osumat.length ? osumat[i + 1].index : koodi.length;
      const laji = LAJIT.find((n) => osuma.groups[n] !== undefined);
      const raaka = koodi.slice(osuma.index + osuma[0].length, loppu);
      const rivi = (koodi.slice(0, osuma.index).match(/\n/g) || []).length + 1;
      lauseet.push({
        laji,
        ryhmat: osuma.groups,
        arvo: siivoa(raaka),
        raaka,
        rivi,
      });
    }
    return lauseet;
  }

  function samaaLaitetta(sana, laite) {
    const a = (sana || "").toLowerCase().replace(/^[:,]+|[:,]+$/g, "");
    const b = (laite || "").toLowerCase();
    return a === b || (a.length >= 4 && (b.startsWith(a) || a.startsWith(b)));
  }

  function jasennaRobottilause(lause) {
    let etu = lause;
    let puhe = null;
    const sano = etsi(SANO, lause);
    if (sano) {
      const jalki = lause.slice(sano.index + sano[0].length);
      const kaksoispiste = jalki.indexOf(":");
      if (kaksoispiste >= 0) {
        etu = lause.slice(0, sano.index) + " " + jalki.slice(0, kaksoispiste);
        puhe = jalki.slice(kaksoispiste + 1).trim();
      } else {
        etu = lause.slice(0, sano.index);
        puhe = jalki.trim();
      }
    }
    const loputon = LOPUTON.test(etu);
    etu = etu.replace(new RegExp(LOPUTON.source, "giu"), " ");

    const toiminnot = [];
    const liikkeet = etsiKaikki(LIIKE, etu);
    const ennen = siivoa(liikkeet.length ? etu.slice(0, liikkeet[0].index) : etu);
    if (ennen) {
      if (SEIS.test(ennen)) toiminnot.push(["seis", ""]);
      else if (HYOKKAA.test(ennen)) toiminnot.push(["hyokkaa", ""]);
      else if (HYPPY.test(ennen)) toiminnot.push(["hyppaa", ""]);
      else toiminnot.push(["tee", ennen]);
    }
    for (let i = 0; i < liikkeet.length; i++) {
      const liike = liikkeet[i];
      const loppu = i + 1 < liikkeet.length ? liikkeet[i + 1].index : etu.length;
      toiminnot.push(["liiku", siivoa(etu.slice(liike.index + liike[0].length, loppu))]);
    }
    if (puhe !== null) toiminnot.push(["sano", puhe]);
    return { toiminnot, loputon };
  }

  function metrit(megat) {
    const m = megat * MEGA_T_METREINA;
    if (m >= 1000) {
      let km = (m / 1000).toFixed(2).replace(/0+$/, "").replace(/\.$/, "").replace(".", ",");
      return `${m} metriä (${km} km)`;
    }
    return `${m} metriä`;
  }

  class Tulkki {
    constructor() {
      this.peli = null;
      this.taso = null;
      this.kenttaKohde = null;
    }

    rakennaPeli(koodi) {
      const lauseet = jasenna(koodi);
      if (!lauseet.length) throw new AAVirhe("Tyhjä coodi. Aloita: Cr-peli.");
      const ensimmainen = lauseet[0];
      if (!ALOITUKSET.has(ensimmainen.laji)) {
        throw new AAVirhe("Coodin alkuun pitää laittaa Cr-peli (tai Ot-yhteys, Hkr-, Blu-yhteys).");
      }
      if (ensimmainen.laji !== "CR") {
        throw new AAVirhe("Peliä varten coodin pitää alkaa: Cr-peli.");
      }
      this.peli = { nimi: null, tasot: [], kentta: {} };
      this.taso = null;
      this.kenttaKohde = this.peli.kentta;
      for (const lause of lauseet) {
        try {
          this._rakenna(lause);
        } catch (e) {
          if (e instanceof AAVirhe) throw new AAVirhe(`rivi ${lause.rivi}: ${e.message}`);
          throw e;
        }
      }
      if (!this.peli.tasot.length) {
        throw new AAVirhe("Pelissä pitää olla ainakin yksi taso (esim: Taso 1: Ankkalinna).");
      }
      return this.peli;
    }

    _vaadiTaso(nimi) {
      if (this.taso === null) {
        throw new AAVirhe(`'${nimi}' kuuluu tasolle. Kirjoita ensin esim: Taso 1: Ankkalinna.`);
      }
    }

    _tuntematon(teksti) {
      if (teksti) throw new AAVirhe(`Tuntematon coodi: '${teksti}'`);
    }

    _rakenna(lause) {
      switch (lause.laji) {
        case "CR": {
          const nimi = lause.arvo.replace(/^(?:peli\s+)?name\s*:?/iu, "").trim();
          if (nimi) this.peli.nimi = nimi;
          break;
        }
        case "NIMI":
          if (!lause.arvo) throw new AAVirhe("Peli name tarvitsee nimen, esim: Peli name: Akun suuri seikkailu.");
          this.peli.nimi = lause.arvo;
          break;
        case "TASO": {
          const numero = parseInt(lause.ryhmat.taso, 10);
          if (this.peli.tasot.some((t) => t.numero === numero)) {
            throw new AAVirhe(`Taso ${numero} on jo tehty.`);
          }
          this.taso = {
            numero,
            nimi: lause.arvo || null,
            viholliset: null,
            maara: null,
            koko: null,
            bos: null,
            kestavyys: null,
            kentta: {},
            pankit: [],
            kaupat: [],
          };
          this.peli.tasot.push(this.taso);
          this.kenttaKohde = this.taso.kentta;
          break;
        }
        case "VIHOLLISET":
          this._vaadiTaso("viholliset");
          this.taso.viholliset = lause.ryhmat.vih.toLowerCase() === "kyllä";
          this._tuntematon(lause.arvo);
          break;
        case "MAARA":
          this._vaadiTaso("Määrä");
          if (this.taso.viholliset !== true) throw new AAVirhe("Määrä tarvitsee ensin: viholliset-kyllä.");
          if (!/^\d+$/.test(lause.arvo)) throw new AAVirhe(`Määrä pitää olla numero, ei '${lause.arvo}'.`);
          this.taso.maara = parseInt(lause.arvo, 10);
          break;
        case "KOKO":
          this._vaadiTaso("koko");
          this.taso.koko = parseInt(lause.ryhmat.koko, 10);
          this._tuntematon(lause.arvo);
          break;
        case "BOS":
          this._vaadiTaso("Pää bos");
          this.taso.bos = lause.ryhmat.bos.toLowerCase() === "kyllä";
          this._tuntematon(lause.arvo);
          break;
        case "BOSKESTO":
          this._vaadiTaso("Pää bos kestävyys");
          if (this.taso.bos !== true) throw new AAVirhe("Pää bos kestävyys tarvitsee ensin: Pää bos-kyllä.");
          if (!/^\d+$/.test(lause.arvo)) throw new AAVirhe(`Pää bos kestävyys pitää olla numero, ei '${lause.arvo}'.`);
          this.taso.kestavyys = parseInt(lause.arvo, 10);
          break;
        case "PANKKI": {
          this._vaadiTaso("Pankki");
          if (!lause.arvo) throw new AAVirhe("Pankki tarvitsee nimen, esim: Pankki: Ankkalinnan keskuspankki.");
          this.taso.pankit.push({ nimi: lause.arvo, raha: null });
          break;
        }
        case "RAHA": {
          this._vaadiTaso("Raha");
          const n = lause.arvo.match(/\d+/);
          if (!this.taso.pankit.length) throw new AAVirhe("Raha kuuluu pankille. Kirjoita ensin: Pankki: ...");
          if (!n) throw new AAVirhe(`Raha pitää olla numero, ei '${lause.arvo}'.`);
          this.taso.pankit[this.taso.pankit.length - 1].raha = parseInt(n[0], 10);
          break;
        }
        case "KAUPPA": {
          this._vaadiTaso("Kauppa");
          if (!lause.arvo) throw new AAVirhe("Kauppa tarvitsee nimen, esim: Kauppa: Ankkalinnan asekauppa.");
          this.taso.kaupat.push({ nimi: lause.arvo });
          break;
        }
        case "OSTA":
          throw new AAVirhe("Osta toimii pelin sisäisessä konsolissa, ei pelin luonnissa.");
        case "KET":
          if (lause.arvo) this.kenttaKohde.kuvaus = lause.arvo;
          break;
        case "MAA":
          this.kenttaKohde.maa = lause.arvo;
          break;
        case "ILMA":
          this.kenttaKohde.ilma = lause.arvo;
          break;
        case "OT":
          throw new AAVirhe("Ot-yhteyttä ei käytetä pelin coodissa. Se on in-game konsolia varten.");
        case "HKR":
        case "KV":
        case "SEND":
        case "BLU":
        case "VA":
        case "USERS":
        case "CONNECT":
        case "VIRUS":
        case "VAARA":
          throw new AAVirhe(`'${lause.laji}' ei kuulu pelin coodiin. Aja se pelin sisäisessä konsolissa.`);
        default:
          this._tuntematon(lause.arvo);
      }
    }

    // --- In-game live execution ---
    ajaLive(koodi, api) {
      const rivit = [];
      const sano = (t) => rivit.push(t);
      if (!koodi || !koodi.trim()) return { rivit };

      // A keyword-less line (e.g. "Akurobotti kävele pankille") is a bare robot command.
      if (etsiKaikki(KUVIO, koodi).length === 0 && !/(?<![\w-])ota?\s+yhteys\b/iu.test(koodi)) {
        try {
          this._robotti(koodi, api, sano);
        } catch (e) {
          if (e instanceof AAVirhe) return { rivit, virhe: e.message };
          throw e;
        }
        return { rivit };
      }

      let lauseet;
      try {
        lauseet = jasenna(koodi);
      } catch (e) {
        if (e instanceof AAVirhe) return { rivit, virhe: e.message };
        throw e;
      }
      if (!lauseet.length) return { rivit };

      const tila = { hkr: null, kaivettu: [], blu: null, virus: null };
      for (const lause of lauseet) {
        try {
          this._live(lause, api, sano, tila);
        } catch (e) {
          if (e instanceof AAVirhe) return { rivit, virhe: e.message };
          throw e;
        }
      }
      return { rivit };
    }

    _live(lause, api, sano, tila) {
      switch (lause.laji) {
        case "OT": {
          const komennot = pilkoOt(lause.raaka);
          sano(`Otetaan yhteys: ${komennot.laite} ... yhteys OK!`);
          for (const k of komennot.komennot) this._robotti(k, api, sano);
          break;
        }
        case "HKR":
          if (!lause.arvo) throw new AAVirhe("Kerro mihin tunkeudutaan, esim: Hkr-Ankallispankki.");
          tila.hkr = lause.arvo;
          tila.kaivettu = [];
          sano(`Tunkeudutaan: ${tila.hkr} ...`);
          break;
        case "KV": {
          if (tila.hkr === null) throw new AAVirhe("Kv tarvitsee ensin Hkr-coodin: Hkr-pankki. Kv: ...");
          if (!lause.arvo) throw new AAVirhe("Kerro mitä kaivetaan, esim: Kv,ka: Raha.");
          const kaikki = lause.ryhmat.ka !== undefined;
          sano(`${kaikki ? "Kaivetaan kaikki" : "Kaivetaan"}: ${lause.arvo} ...`);
          tila.kaivettu.push(lause.arvo);
          break;
        }
        case "SEND": {
          const kohde = lause.arvo;
          if (!kohde) throw new AAVirhe("Kerro minne lähetetään, esim: Send-tänne.");
          if (tila.blu && tila.blu.yhdistetyt.length) {
            this._lahetaBlu(kohde, tila, sano);
          } else if (tila.hkr !== null) {
            if (!tila.kaivettu.length) throw new AAVirhe("Ei ole mitään lähetettävää. Kaiva ensin: Kv: ...");
            this._ryosta(tila.hkr, tila.kaivettu, api, sano);
          } else {
            throw new AAVirhe("Send tarvitsee ensin Hkr- tai Blu-yhteyden.");
          }
          break;
        }
        case "BLU":
          tila.blu = { laitteet: naytaLaitteet(), valitut: [], yhdistetyt: [] };
          sano(`Blu-yhteys: haravoidaan ... löytyi ${tila.blu.laitteet.length} laitetta. (leikkiä)`);
          break;
        case "USERS":
          if (!tila.blu) throw new AAVirhe("Blu-users tarvitsee ensin: Blu-yhteys.");
          sano("Blu-users: " + tila.blu.laitteet.join(", "));
          break;
        case "VA":
          if (!tila.blu) throw new AAVirhe("Va tarvitsee ensin: Blu-yhteys.");
          if (lause.ryhmat.vaka !== undefined) {
            tila.blu.valitut = tila.blu.laitteet.slice();
            sano(`Valittu kaikki blu-users (${tila.blu.valitut.length} kpl).`);
          } else if (lause.arvo) {
            tila.blu.valitut.push(lause.arvo);
            sano(`Valittu: ${lause.arvo}`);
          } else {
            throw new AAVirhe("Kerro kuka valitaan, esim: Va,ka blu-users.");
          }
          break;
        case "CONNECT":
          if (!tila.blu) throw new AAVirhe("Connect tarvitsee ensin: Blu-yhteys.");
          if (!tila.blu.valitut.length) throw new AAVirhe("Valitse ensin käyttäjät: Va,ka blu-users.");
          tila.blu.yhdistetyt = tila.blu.valitut.slice();
          sano(`Yhdistetty ${tila.blu.yhdistetyt.length} laitteeseen.`);
          break;
        case "VIRUS":
          tila.virus = { vaara: null };
          break;
        case "VAARA": {
          if (!tila.virus) throw new AAVirhe("Vaara aste kuuluu viruksen perään: 'Virus: Vaara aste: Max'.");
          const a = lause.arvo.toLowerCase();
          tila.virus.vaara = a === "max" || a === "maximi" || a === "maksimi" ? "Max" : (parseInt(lause.arvo, 10) || 0);
          break;
        }
        case "OSTA": {
          if (!lause.arvo) throw new AAVirhe("Kerro mitä ostetaan, esim: Osta: Kävelykeppi.");
          const tulos = api.osta(lause.arvo);
          sano(tulos.ok ? tulos.viesti : `Ei onnistunut: ${tulos.syy}`);
          break;
        }
        case "CR":
          throw new AAVirhe("Cr-peli luodaan yläkentässä, ei pelin sisällä.");
        default:
          throw new AAVirhe(`'${lause.laji}' kuuluu pelin luontiin, ei pelin sisäiseen konsoliin.`);
      }
    }

    _robotti(komento, api, sano) {
      const { toiminnot, loputon } = jasennaRobottilause(komento);
      if (!toiminnot.length) return;
      for (const [laji, arvo] of toiminnot) {
        if (laji === "sano") {
          api.sano(arvo);
          sano(`[Akurobotti] sanoo: "${arvo}"`);
        } else if (laji === "liiku") {
          const tulos = api.kavele(arvo, loputon);
          sano(`[Akurobotti] ${tulos}`);
        } else if (laji === "seis") {
          api.seis();
          sano("[Akurobotti] pysähtyy.");
        } else if (laji === "hyokkaa") {
          const t = api.hyokkaa();
          sano(`[Akurobotti] ${t}`);
        } else if (laji === "hyppaa") {
          api.hyppaa();
          sano("[Akurobotti] hyppää.");
        } else {
          sano(`[Akurobotti] ${arvo}`);
        }
      }
    }

    _ryosta(pankkiNimi, kaivettu, api, sano) {
      const haluaaRahaa = kaivettu.some((k) => /rah|money|€|euro/i.test(k));
      const tulos = api.ryostaPankki(pankkiNimi);
      if (!tulos.ok) {
        sano(`Ei onnistunut: ${tulos.syy}`);
        return;
      }
      if (haluaaRahaa) {
        sano(`Ryöstettiin ${tulos.summa} rahaa pankista '${tulos.nimi}'! (leikkiä)`);
      } else {
        sano(`Kaivettiin ${kaivettu.join(", ")} ja saatiin ${tulos.summa} rahaa pankista '${tulos.nimi}'! (leikkiä)`);
      }
    }

    _lahetaBlu(asia, tila, sano) {
      if (asia.toLowerCase() !== "virus") {
        sano(`Lähetetään ${asia} ${tila.blu.yhdistetyt.length} laitteeseen ... valmis! (leikkiä)`);
        return;
      }
      const vaara = tila.virus && tila.virus.vaara !== null ? tila.virus.vaara : 0;
      sano(`Lähetetään virus ${tila.blu.yhdistetyt.length} laitteeseen. Vaara aste: ${vaara}. (leikkiä)`);
    }
  }

  function pilkoOt(raaka) {
    let osat = raaka.split(/[.\n!?]+/).map(siivoa).filter(Boolean);
    let laite = "Akurobotti";
    if (osat.length) {
      const eka = osat[0];
      if (LIIKE.test(eka) || SANO.test(eka) || SEIS.test(eka) || HYPPY.test(eka) || HYOKKAA.test(eka)) {
        const [l, ...loput] = eka.split(/\s+/);
        laite = l;
        osat[0] = loput.join(" ");
      } else {
        laite = eka;
        osat = osat.slice(1);
      }
    }
    const komennot = [];
    for (let osa of osat) {
      const [sana, ...loput] = osa.split(/\s+/);
      if (samaaLaitetta(sana, laite)) osa = loput.join(" ");
      if (siivoa(osa)) komennot.push(osa);
    }
    return { laite: laite.replace(/^[:,]+|[:,]+$/g, ""), komennot };
  }

  function naytaLaitteet() {
    const n = 3 + Math.floor(Math.random() * 6);
    const a = [];
    for (let i = 0; i < n; i++) a.push(`Ankkalinna-PC-${100 + Math.floor(Math.random() * 900)}`);
    return a;
  }

  const AA = {
    AAVirhe,
    Tulkki,
    jasenna,
    jasennaRobottilause,
    samaaLaitetta,
    siivoa,
    metrit,
    MEGA_T_METREINA,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = AA;
  global.AA = AA;
})(typeof window !== "undefined" ? window : globalThis);
