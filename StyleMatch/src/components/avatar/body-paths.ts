// Fixed body geometry for the two avatar figures.
// Everything is expressed in a shared 240x520 viewBox so the two genders
// line up with the same head/neck position and overall proportions.

export type Gender = "female" | "male";

export interface RegionBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BodyConfig {
  // Cosmetic, non-clothing parts
  headCx: number;
  headCy: number;
  headR: number;
  hairPath: string;
  neckPath: string;
  leftArmPath: string;
  rightArmPath: string;

  // Clothing regions — each has a clip path (for the item image) and a
  // bounding box (so the image is placed/cropped sensibly before clipping)
  torso: { clip: string; box: RegionBox };
  outerwear: { clip: string; box: RegionBox };
  legs: { clip: string; box: RegionBox };
  shoeLeft: { clip: string; box: RegionBox };
  shoeRight: { clip: string; box: RegionBox };

  skinTone: string;
  hairColor: string;
}

export const BODY_CONFIG: Record<Gender, BodyConfig> = {
  female: {
    headCx: 120,
    headCy: 55,
    headR: 34,
    hairPath:
      "M86,40 Q90,10 120,10 Q150,10 154,40 L158,95 Q150,70 120,68 Q90,70 82,95 Z",
    neckPath: "M110,84 L130,84 L130,104 L110,104 Z",
    leftArmPath: "M78,105 Q62,150 66,215 L82,215 Q80,155 92,110 Z",
    rightArmPath: "M162,105 Q178,150 174,215 L158,215 Q160,155 148,110 Z",

    torso: {
      clip: "M86,102 L154,102 L149,176 L157,224 L83,224 L91,176 Z",
      box: { x: 80, y: 100, width: 80, height: 126 },
    },
    outerwear: {
      clip: "M77,99 L163,99 L156,182 L165,228 L75,228 L84,182 Z",
      box: { x: 72, y: 97, width: 96, height: 133 },
    },
    legs: {
      clip: "M84,226 L118,226 L112,455 L90,455 Z M122,226 L156,226 L150,455 L128,455 Z",
      box: { x: 82, y: 224, width: 76, height: 233 },
    },
    shoeLeft: {
      clip: "M78,448 Q78,462 96,464 L112,464 L112,452 Z",
      box: { x: 76, y: 446, width: 38, height: 20 },
    },
    shoeRight: {
      clip: "M162,448 Q162,462 144,464 L128,464 L128,452 Z",
      box: { x: 126, y: 446, width: 38, height: 20 },
    },

    skinTone: "#EFC7A3",
    hairColor: "#4A3324",
  },

  male: {
    headCx: 120,
    headCy: 54,
    headR: 35,
    hairPath: "M84,44 Q88,14 120,13 Q152,14 156,44 L154,58 Q120,38 86,58 Z",
    neckPath: "M108,84 L132,84 L132,106 L108,106 Z",
    leftArmPath: "M68,104 Q54,150 60,220 L78,220 Q74,158 86,108 Z",
    rightArmPath: "M172,104 Q186,150 180,220 L162,220 Q166,158 154,108 Z",

    torso: {
      clip: "M72,100 L168,100 L163,224 L77,224 Z",
      box: { x: 68, y: 98, width: 104, height: 128 },
    },
    outerwear: {
      clip: "M62,96 L178,96 L171,230 L69,230 Z",
      box: { x: 58, y: 94, width: 124, height: 138 },
    },
    legs: {
      clip: "M80,222 L120,222 L112,458 L86,458 Z M120,222 L160,222 L154,458 L128,458 Z",
      box: { x: 78, y: 220, width: 82, height: 240 },
    },
    shoeLeft: {
      clip: "M76,450 Q76,466 96,468 L114,468 L114,454 Z",
      box: { x: 74, y: 448, width: 42, height: 22 },
    },
    shoeRight: {
      clip: "M164,450 Q164,466 144,468 L126,468 L126,454 Z",
      box: { x: 122, y: 448, width: 42, height: 22 },
    },

    skinTone: "#E8B98C",
    hairColor: "#2B2118",
  },
};
