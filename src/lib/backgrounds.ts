import bgMountains from "@/assets/bg-mountains.jpg";
import bgCity from "@/assets/bg-city.jpg";
import bgSpace from "@/assets/bg-space.jpg";
import bgForest from "@/assets/bg-forest.jpg";

export type BackgroundOption = {
  id: string;
  label: { en: string; pt: string };
  src: string | null;
};

/** Ambient scenes for the Home / Focus environment. `none` keeps the flat dark theme. */
export const BACKGROUNDS: BackgroundOption[] = [
  { id: "shuffle", label: { en: "Shuffle scenes", pt: "Alternar cenas" }, src: bgMountains },
  { id: "mountains", label: { en: "Mountains at dusk", pt: "Montanhas ao anoitecer" }, src: bgMountains },
  { id: "forest", label: { en: "Misty forest", pt: "Floresta com névoa" }, src: bgForest },
  { id: "city", label: { en: "Night city", pt: "Cidade à noite" }, src: bgCity },
  { id: "space", label: { en: "Deep space", pt: "Espaço profundo" }, src: bgSpace },
  { id: "none", label: { en: "No image", pt: "Sem imagem" }, src: null },
];

/** Ordered list of photos used by the shuffle rotation. */
export const SHUFFLE_SRCS: string[] = [bgMountains, bgForest, bgCity, bgSpace];

export const backgroundById = (id: string) =>
  BACKGROUNDS.find((b) => b.id === id) ?? BACKGROUNDS[0]!;
