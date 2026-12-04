export interface LookDefinition {
  id: string;
  lookNumber: string;
  title: string;
  subtitle: string;
  description: string;
  modelImage: string;
  collectionSlug: string;
  /** Real product IDs from Supabase / StoreContext linked to this look */
  productIds: string[];
  displayOrder: number;
  active: boolean;
}

/**
 * Central Lookbook Configuration for Section 02: Try the Look.
 * Associate real product IDs in `productIds`, or leave empty to auto-match
 * live products by collection/category when available.
 */
export const LOOKS_CONFIG: LookDefinition[] = [
  {
    id: "look-bridal-classic",
    lookNumber: "Look 01",
    title: "THE BRIDAL CLASSIC",
    subtitle: "Bridal Heritage",
    description: "Traditional crimson and antique-gold silk with intricate zari borders.",
    modelImage: "/images/collections/bridal-heritage.jpg",
    collectionSlug: "bridal-heritage",
    productIds: [],
    displayOrder: 1,
    active: true,
  },
  {
    id: "look-golden-grace",
    lookNumber: "Look 02",
    title: "THE GOLDEN GRACE",
    subtitle: "Kanchipuram Classics",
    description: "A graceful union of forest-green korvai silk and warm temple gold.",
    modelImage: "/images/collections/kanchipuram-classics.jpg",
    collectionSlug: "kanchipuram-classics",
    productIds: [],
    displayOrder: 2,
    active: true,
  },
  {
    id: "look-banarasi-ivory",
    lookNumber: "Look 03",
    title: "THE ROYAL IVORY",
    subtitle: "Banarasi Elegance",
    description: "Handwoven ivory brocade illuminated with delicate kadwa zari motifs.",
    modelImage: "/images/collections/banarasi-elegance.jpg",
    collectionSlug: "banarasi-elegance",
    productIds: [],
    displayOrder: 3,
    active: true,
  },
  {
    id: "look-festive-edit",
    lookNumber: "Look 04",
    title: "THE FESTIVE EDIT",
    subtitle: "Festive Glow",
    description: "Vibrant marigold and vermilion silk styling for luminous celebrations.",
    modelImage: "/images/collections/festive-glow.jpg",
    collectionSlug: "festive-glow",
    productIds: [],
    displayOrder: 4,
    active: true,
  },
];
