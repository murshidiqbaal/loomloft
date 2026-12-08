export interface MuseReelItem {
  id: string;
  title: string;
  caption: string;
  collectionName: string;
  collectionHref: string;
  posterUrl: string;
  posterAlt: string;
  videoUrl?: string;
  productMatch?: {
    name: string;
    slug: string;
  };
}
