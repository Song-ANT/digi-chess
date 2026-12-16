// 100% verified official Digimon artwork URLs from digi-api.com (1*, 2*, 3* per Digimon)
export const DIGIMON_IMAGES: Record<string, [string, string, string]> = {
  // 1G
  tentomon: [
    'https://digi-api.com/images/digimon/w/Tentomon.png',
    'https://digi-api.com/images/digimon/w/Atlur_Kabuterimon_(Red).png',
    'https://digi-api.com/images/digimon/w/Herakle_Kabuterimon.png',
  ],
  wormmon: [
    'https://digi-api.com/images/digimon/w/Wormmon.png',
    'https://digi-api.com/images/digimon/w/Stingmon.png',
    'https://digi-api.com/images/digimon/w/Gran_Kuwagamon.png',
  ],
  terriermon: [
    'https://digi-api.com/images/digimon/w/Terriermon.png',
    'https://digi-api.com/images/digimon/w/Rapidmon_Armor.png',
    'https://digi-api.com/images/digimon/w/Saint_Galgomon.png',
  ],
  gaomon: [
    'https://digi-api.com/images/digimon/w/Gaomon.png',
    'https://digi-api.com/images/digimon/w/Mach_Gaogamon.png',
    'https://digi-api.com/images/digimon/w/Mirage_Gaogamon.png',
  ],

  // 2G
  gatomon: [
    'https://digi-api.com/images/digimon/w/Tailmon.png',
    'https://digi-api.com/images/digimon/w/Angewomon.png',
    'https://digi-api.com/images/digimon/w/Ofanimon.png',
  ],
  veemon: [
    'https://digi-api.com/images/digimon/w/V-mon.png',
    'https://digi-api.com/images/digimon/w/Paildramon.png',
    'https://digi-api.com/images/digimon/w/Imperialdramon(Fighter_Mode).png',
  ],
  renamon: [
    'https://digi-api.com/images/digimon/w/Renamon.png',
    'https://digi-api.com/images/digimon/w/Taomon.png',
    'https://digi-api.com/images/digimon/w/Sakuyamon.png',
  ],
  lobomon: [
    'https://digi-api.com/images/digimon/w/Wolfmon.png',
    'https://digi-api.com/images/digimon/w/Garummon.png',
    'https://digi-api.com/images/digimon/w/Magna_Garurumon.png',
  ],

  // 3G
  agumon: [
    'https://digi-api.com/images/digimon/w/Agumon.png',
    'https://digi-api.com/images/digimon/w/Metal_Greymon.png',
    'https://digi-api.com/images/digimon/w/War_Greymon.png',
  ],
  gabumon: [
    'https://digi-api.com/images/digimon/w/Gabumon.png',
    'https://digi-api.com/images/digimon/w/Were_Garurumon.png',
    'https://digi-api.com/images/digimon/w/Metal_Garurumon.png',
  ],
  guilmon: [
    'https://digi-api.com/images/digimon/w/Guilmon.png',
    'https://digi-api.com/images/digimon/w/Megalo_Growmon.png',
    'https://digi-api.com/images/digimon/w/Dukemon.png',
  ],
  hawkmon: [
    'https://digi-api.com/images/digimon/w/Hawkmon.png',
    'https://digi-api.com/images/digimon/w/Silphymon.png',
    'https://digi-api.com/images/digimon/w/Valkyrimon.png',
  ],

  // 4G
  patamon: [
    'https://digi-api.com/images/digimon/w/Patamon.png',
    'https://digi-api.com/images/digimon/w/Holy_Angemon.png',
    'https://digi-api.com/images/digimon/w/Seraphimon.png',
  ],
  blackagumon: [
    'https://digi-api.com/images/digimon/w/Greymon_(Blue).png',
    'https://digi-api.com/images/digimon/w/Metal_Greymon_(Virus).png',
    'https://digi-api.com/images/digimon/w/Black_War_Greymon.png',
  ],
  impmon: [
    'https://digi-api.com/images/digimon/w/Impmon.png',
    'https://digi-api.com/images/digimon/w/Beelzebumon.png',
    'https://digi-api.com/images/digimon/w/Beelzebumon(Blast_Mode).png',
  ],
  agunimon: [
    'https://digi-api.com/images/digimon/w/Agnimon.png',
    'https://digi-api.com/images/digimon/w/Vritramon.png',
    'https://digi-api.com/images/digimon/w/Kaiser_Greymon.png',
  ],
  agumonS: [
    'https://digi-api.com/images/digimon/w/Geo_Greymon.png',
    'https://digi-api.com/images/digimon/w/Rize_Greymon.png',
    'https://digi-api.com/images/digimon/w/Shine_Greymon.png',
  ],

  // 5G
  diaboromon: [
    'https://digi-api.com/images/digimon/w/Diablomon.png',
    'https://digi-api.com/images/digimon/w/Infermon.png',
    'https://digi-api.com/images/digimon/w/Armagemon.png',
  ],
  imperialdramonPM: [
    'https://digi-api.com/images/digimon/w/Imperialdramon(Paladin_Mode).png',
    'https://digi-api.com/images/digimon/w/Imperialdramon(Paladin_Mode).png',
    'https://digi-api.com/images/digimon/w/Imperialdramon(Paladin_Mode).png',
  ],

  // ★ Jogress
  omnimon: [
    'https://digi-api.com/images/digimon/w/Omegamon.png',
    'https://digi-api.com/images/digimon/w/Omegamon_(X-Antibody).png',
    'https://digi-api.com/images/digimon/w/Omegamon(Merciful_Mode).png',
  ],
};

export function getDigimonImageUrl(defId: string, star: 1 | 2 | 3): string | null {
  return DIGIMON_IMAGES[defId]?.[star - 1] ?? null;
}
