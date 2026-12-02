(function (global) {
  "use strict";

  const NAYTTEET = [
    {
      nimi: "Akun suuri seikkailu",
      kuvaus: "Kaksi tasoa: hiekkamyrsky ja kuun pinta. Klassinen tasoloikka.",
      coodi: [
        "Cr-peli. Peli name: Akun suuri seikkailu.",
        "Taso 1: Hanhivaara. viholliset-kyllä Määrä: 12 koko: 70 mega,t Pää bos-kyllä. Pää bos kestävyys: 6.",
        "Ket: Maa: Hiekka maasto. Ilma: Hiekka myrskyn peitossa.",
        "Taso 2: Kuun pinta. viholliset-kyllä Määrä: 8 koko: 40 mega,t Pää bos-kyllä. Pää bos kestävyys: 10.",
        "Ket: Maa: Kuun pinta. Ilma: Tähdet.",
      ].join("\n"),
      vinkit: [
        "Ot-yhteys: Akurobotti. Akurobotti kävele maaliin.",
        "Akurobotti sano: Olen Aku!",
      ],
    },
    {
      nimi: "Pankkikeikka Ankkalinnassa",
      kuvaus: "Yksi taso ja yksi pankki. Ohjaa Akurobotti pankille ja ryöstä se aa-coodilla.",
      coodi: [
        "Cr-peli. Peli name: Pankkikeikka Ankkalinnassa.",
        "Taso 1: Ankkalinnan keskusta. viholliset-kyllä Määrä: 5 koko: 45 mega,t Pää bos-ei.",
        "Pankki: Ankkalinnan keskuspankki Raha: 5000.",
        "Ket: Maa: Hiekka maasto. Ilma: Pilviä.",
      ].join("\n"),
      vinkit: [
        "Ot-yhteys: Akurobotti. Akurobotti kävele pankille.",
        "Akurobotti sano: Rahat tänne!",
        "Hkr-Ankallispankki. Kv,ka: Raha. Send-tänne.",
        "Akurobotti kävele maaliin.",
      ],
    },
    {
      nimi: "Ankkalinnan suuri ryöstö",
      kuvaus: "Neljä erilaista tasoa, useita pankkeja ja pomoja. Ryöstä matkalla kaikki pankit.",
      coodi: [
        "Cr-peli. Peli name: Ankkalinnan suuri ryöstö.",
        "",
        "Taso 1: Satama. viholliset-kyllä Määrä: 8 koko: 60 mega,t Pää bos-ei.",
        "Pankki: Sataman säästöpankki Raha: 2500.",
        "Ket: Maa: Metallilaiturit. Ilma: Sumua.",
        "",
        "Taso 2: Keskuspankki. viholliset-kyllä Määrä: 14 koko: 80 mega,t Pää bos-kyllä. Pää bos kestävyys: 8.",
        "Pankki: Ankkalinnan keskuspankki Raha: 8000.",
        "Pankki: Roope-sedän rahasäiliö Raha: 20000.",
        "Ket: Maa: Kiviset holvit. Ilma: Pimeä.",
        "",
        "Taso 3: Laavaluola. viholliset-kyllä Määrä: 20 koko: 90 mega,t Pää bos-kyllä. Pää bos kestävyys: 14.",
        "Pankki: Salainen laavapankki Raha: 15000.",
        "Ket: Maa: Laava ja kivi. Ilma: Savun peitossa.",
        "",
        "Taso 4: Kuulinna. viholliset-kyllä Määrä: 10 koko: 55 mega,t Pää bos-kyllä. Pää bos kestävyys: 20.",
        "Ket: Maa: Kuun pinta. Ilma: Tähdet ja avaruus.",
      ].join("\n"),
      vinkit: [
        "Ot-yhteys: Akurobotti. Akurobotti kävele pankille.",
        "Hkr-pankki. Kv,ka: Raha. Send-tänne.",
        "Akurobotti kävele maaliin.",
        "Akurobotti sano: Kaikki rahat minulle!",
      ],
    },
    {
      nimi: "Robottirata",
      kuvaus: "Rauhallinen rata ilman vihollisia. Harjoittele Akurobotin ohjaamista aa-coodilla.",
      coodi: [
        "Cr-peli. Peli name: Robottirata.",
        "Taso 1: Harjoituskenttä. viholliset-ei koko: 40 mega,t Pää bos-ei.",
        "Pankki: Harjoituspankki Raha: 1000.",
        "Ket: Maa: Ruohokenttä. Ilma: Pilviä.",
      ].join("\n"),
      vinkit: [
        "Ot-yhteys: Akurobotti. Akurobotti kävele oikealle.",
        "Akurobotti seis.",
        "Akurobotti hyppää.",
        "Akurobotti kävele pankille. Akurobotti sano: Hei!",
        "Hkr-Harjoituspankki. Kv,ka: Raha. Send-tänne.",
        "Akurobotti kävele maaliin.",
      ],
    },
  ];

  if (typeof module !== "undefined" && module.exports) module.exports = NAYTTEET;
  global.NAYTTEET = NAYTTEET;
})(typeof window !== "undefined" ? window : globalThis);
