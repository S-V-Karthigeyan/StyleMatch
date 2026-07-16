import { BODY_CONFIG, type Gender } from "./body-paths";

export interface OutfitAvatarProps {
  gender: Gender;
  /** Signed image URLs for the currently-matched outfit, by slot. */
  tops?: string | null | undefined;
  bottoms?: string | null | undefined;
  outerwear?: string | null | undefined;
  shoes?: string | null | undefined;
  className?: string;
}

const BASE_TOP_FILL = "#E5E1DC"; // neutral undershirt shown before a top is picked
const BASE_BOTTOM_FILL = "#D8D3CC"; // neutral base layer before bottoms are picked
const BASE_SHOE_FILL = "#C9C4BC";

/**
 * Fixed male/female figure. Selected wardrobe items are clipped into the
 * relevant body region (torso / legs / feet) so the outfit reads as "worn"
 * rather than shown as flat product photos.
 *
 * Note: this is a stylized approximation, not a true virtual try-on — sleeves,
 * necklines, and exact garment shape aren't detected from the source photo.
 */
export function OutfitAvatar({ gender, tops, bottoms, outerwear, shoes, className }: OutfitAvatarProps) {
  const c = BODY_CONFIG[gender];
  const uid = gender; // stable id namespace so two avatars on one page don't clash

  return (
    <svg viewBox="0 0 240 520" className={className} role="img" aria-label={`${gender} avatar wearing matched outfit`}>
      <defs>
        <clipPath id={`${uid}-torso`}>
          <path d={c.torso.clip} />
        </clipPath>
        <clipPath id={`${uid}-outerwear`}>
          <path d={c.outerwear.clip} />
        </clipPath>
        <clipPath id={`${uid}-legs`}>
          <path d={c.legs.clip} />
        </clipPath>
        <clipPath id={`${uid}-shoeLeft`}>
          <path d={c.shoeLeft.clip} />
        </clipPath>
        <clipPath id={`${uid}-shoeRight`}>
          <path d={c.shoeRight.clip} />
        </clipPath>
      </defs>

      {/* Base body */}
      <circle cx={c.headCx} cy={c.headCy} r={c.headR} fill={c.skinTone} />
      <path d={c.neckPath} fill={c.skinTone} />
      <path d={c.leftArmPath} fill={c.skinTone} />
      <path d={c.rightArmPath} fill={c.skinTone} />
      <path d={c.hairPath} fill={c.hairColor} />

      {/* Legs / bottoms */}
      <path d={c.legs.clip} fill={BASE_BOTTOM_FILL} />
      {bottoms && (
        <image
          href={bottoms}
          x={c.legs.box.x}
          y={c.legs.box.y}
          width={c.legs.box.width}
          height={c.legs.box.height}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${uid}-legs)`}
        />
      )}

      {/* Feet / shoes */}
      <path d={c.shoeLeft.clip} fill={BASE_SHOE_FILL} />
      <path d={c.shoeRight.clip} fill={BASE_SHOE_FILL} />
      {shoes && (
        <>
          <image
            href={shoes}
            x={c.shoeLeft.box.x}
            y={c.shoeLeft.box.y}
            width={c.shoeLeft.box.width}
            height={c.shoeLeft.box.height}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${uid}-shoeLeft)`}
          />
          <image
            href={shoes}
            x={c.shoeRight.box.x}
            y={c.shoeRight.box.y}
            width={c.shoeRight.box.width}
            height={c.shoeRight.box.height}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${uid}-shoeRight)`}
          />
        </>
      )}

      {/* Torso / top */}
      <path d={c.torso.clip} fill={BASE_TOP_FILL} />
      {tops && (
        <image
          href={tops}
          x={c.torso.box.x}
          y={c.torso.box.y}
          width={c.torso.box.width}
          height={c.torso.box.height}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${uid}-torso)`}
        />
      )}

      {/* Outerwear layered on top of everything on the torso */}
      {outerwear && (
        <image
          href={outerwear}
          x={c.outerwear.box.x}
          y={c.outerwear.box.y}
          width={c.outerwear.box.width}
          height={c.outerwear.box.height}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${uid}-outerwear)`}
          opacity={0.97}
        />
      )}
    </svg>
  );
}
