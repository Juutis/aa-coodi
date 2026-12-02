(function (global) {
  "use strict";

  const NAYTTEET = [
    {
      nimi: "Akun suuri seikkailu",
      kuvaus: "Kaksi tasoa ylhäältä kuvattuna. Hae asekaupasta ase ja kukista pomot.",
      coodi: [
        "Cr-peli. Peli name: Akun suuri seikkailu.",
        "Taso 1: Hanhivaara. viholliset-kyllä Määrä: 8 koko: 55 mega,t Pää bos-kyllä. Pää bos kestävyys: 6.",
        "Kauppa: Hanhivaaran asekauppa.",
        "Pankki: Hanhivaaran pankki Raha: 2000.",
        "Ket: Maa: Hiekka maasto. Ilma: Myrsky.",
        "Taso 2: Kuun pinta. viholliset-kyllä Määrä: 6 koko: 45 mega,t Pää bos-kyllä. Pää bos kestävyys: 10.",
        "Kauppa: Kuukauppa.",
        "Ket: Maa: Kuun pinta. Ilma: Tähdet.",
      ].join("\n"),
      vinkit: [
        "Akurobotti kävele pankille.",
        "Hkr-pankki. Kv,ka: Raha. Send-tänne.",
        "Akurobotti kävele kauppaan.",
        "Osta: Kävelykeppi.",
        "Akurobotti hyökkää.",
      ],
    },
    {
      nimi: "Pankkikeikka Ankkalinnassa",
      kuvaus: "Ryöstä pankki aa-coodilla ja osta rahoilla ase kaupasta.",
      coodi: [
        "Cr-peli. Peli name: Pankkikeikka Ankkalinnassa.",
        "Taso 1: Ankkalinnan keskusta. viholliset-kyllä Määrä: 6 koko: 50 mega,t Pää bos-ei.",
        "Pankki: Ankkalinnan keskuspankki Raha: 5000.",
        "Kauppa: Ankkalinnan asekauppa.",
        "Ket: Maa: Katukivet. Ilma: Pilviä.",
      ].join("\n"),
      vinkit: [
        "Ot-yhteys: Akurobotti. Akurobotti kävele pankille.",
        "Akurobotti sano: Rahat tänne!",
        "Hkr-Ankallispankki. Kv,ka: Raha. Send-tänne.",
        "Akurobotti kävele kauppaan.",
        "Osta: Kolikkolinko.",
        "Akurobotti kävele maaliin.",
      ],
    },
    {
      nimi: "Ankkalinnan suuri ryöstö",
      kuvaus: "Neljä tasoa, useita pankkeja, kauppoja ja pomoja. Varustaudu matkalla.",
      coodi: [
        "Cr-peli. Peli name: Ankkalinnan suuri ryöstö.",
        "",
        "Taso 1: Satama. viholliset-kyllä Määrä: 6 koko: 55 mega,t Pää bos-ei.",
        "Pankki: Sataman säästöpankki Raha: 2500.",
        "Kauppa: Sataman asekoju.",
        "Ket: Maa: Metallilaiturit. Ilma: Sumua.",
        "",
        "Taso 2: Keskuspankki. viholliset-kyllä Määrä: 10 koko: 75 mega,t Pää bos-kyllä. Pää bos kestävyys: 8.",
        "Pankki: Ankkalinnan keskuspankki Raha: 8000.",
        "Pankki: Roope-sedän rahasäiliö Raha: 20000.",
        "Kauppa: Keskustan asekauppa.",
        "Ket: Maa: Kiviset holvit. Ilma: Pimeä.",
        "",
        "Taso 3: Laavaluola. viholliset-kyllä Määrä: 14 koko: 85 mega,t Pää bos-kyllä. Pää bos kestävyys: 14.",
        "Pankki: Salainen laavapankki Raha: 15000.",
        "Kauppa: Luolan mustan pörssin kauppa.",
        "Ket: Maa: Laava ja kivi. Ilma: Savun peitossa.",
        "",
        "Taso 4: Kuulinna. viholliset-kyllä Määrä: 8 koko: 60 mega,t Pää bos-kyllä. Pää bos kestävyys: 20.",
        "Kauppa: Kuulinnan asevarasto.",
        "Ket: Maa: Kuun pinta. Ilma: Tähdet ja avaruus.",
      ].join("\n"),
      vinkit: [
        "Akurobotti kävele pankille.",
        "Hkr-pankki. Kv,ka: Raha. Send-tänne.",
        "Akurobotti kävele kauppaan.",
        "Osta: Dynamiittitikku.",
        "Akurobotti hyökkää.",
        "Akurobotti kävele maaliin.",
      ],
    },
    {
      nimi: "Robottirata",
      kuvaus: "Rauhallinen harjoittelurata. Opettele liikkuminen, ryöstö ja ostaminen aa-coodilla.",
      coodi: [
        "Cr-peli. Peli name: Robottirata.",
        "Taso 1: Harjoituskenttä. viholliset-kyllä Määrä: 3 koko: 45 mega,t Pää bos-ei.",
        "Pankki: Harjoituspankki Raha: 1500.",
        "Kauppa: Harjoituskauppa.",
        "Ket: Maa: Ruohokenttä. Ilma: Pilviä.",
      ].join("\n"),
      vinkit: [
        "Ot-yhteys: Akurobotti. Akurobotti kävele oikealle.",
        "Akurobotti seis.",
        "Akurobotti kävele pankille.",
        "Hkr-Harjoituspankki. Kv,ka: Raha. Send-tänne.",
        "Akurobotti kävele kauppaan. Osta: Kävelykeppi.",
        "Akurobotti hyökkää. Akurobotti kävele maaliin.",
      ],
    },
  ];

  if (typeof module !== "undefined" && module.exports) module.exports = NAYTTEET;
  global.NAYTTEET = NAYTTEET;
})(typeof window !== "undefined" ? window : globalThis);
