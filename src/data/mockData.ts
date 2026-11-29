export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  category: "Handloom" | "Men" | "Women" | "Ethnic Wear" | "Casual" | "Festive";
  collection: string;
  fabric: string;
  origin: string;
  weaveTechnique: string;
  description: string;
  story: {
    thread: string;
    craft: string;
    originCluster: string;
    artisanNote: string;
    careInstructions: string[];
  };
  colors: { name: string; hex: string }[];
  sizes: string[];
  stock: number;
  rating: number;
  reviewCount: number;
  images: string[];
  isFeatured?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  badge?: string;
  tags: string[];
}

export interface Review {
  id: string;
  productId?: string;
  productName?: string;
  author: string;
  location: string;
  rating: number;
  date: string;
  comment: string;
  verifiedBuyer: boolean;
  avatar?: string;
}

export interface CollectionItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  itemCount: number;
  featured?: boolean;
  tag: string;
}

export interface OrderItem {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  date: string;
  total: number;
  paymentMethod: "UPI" | "Credit/Debit Card" | "Net Banking" | "Cash on Delivery" | "COD" | "UPI_MANUAL" | "BANK_TRANSFER" | string;
  paymentStatus: "Paid" | "Pending" | "Refunded";
  status: "Pending" | "Confirmed" | "Processing" | "Shipped" | "Delivered" | "Cancelled";
  items: {
    productName: string;
    size: string;
    color: string;
    quantity: number;
    price: number;
    image: string;
  }[];
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
}

export const INITIAL_PRODUCTS: Product[] = [];

export const INITIAL_COLLECTIONS: CollectionItem[] = [];

export const INITIAL_REVIEWS: Review[] = [];

export const INITIAL_ORDERS: OrderItem[] = [];

export const INITIAL_COUPONS: {
  code: string;
  discountPercent: number;
  description: string;
  minOrder: number;
  validUntil: string;
  active: boolean;
}[] = [];

export const CMS_CONTENT = {
  hero: {
    headline: "WEAVING STORIES. THREAD BY THREAD.",
    subheadline: "Timeless handloom craftsmanship, reimagined for the modern wardrobe.",
    primaryCta: "EXPLORE COLLECTION",
    secondaryCta: "DISCOVER OUR STORY",
    scrollIndicator: "SCROLL TO DISCOVER"
  },
  announcement: "COMPLIMENTARY HERITAGE PACKAGING & DOMESTIC INSURED SHIPPING ON ALL ORDERS",
  brandStory: {
    title: "FROM THREAD TO TREND",
    tagline: "Quality in Every Thread",
    steps: [
      {
        phase: "01. The Thread",
        title: "Pure Native Fibers",
        desc: "We source exclusively hand-reeled wild Tussar, organic unbleached desi cotton, and 24k electroplated gold zari."
      },
      {
        phase: "02. The Craft",
        title: "Pit-Loom Heritage",
        desc: "No mechanical or electric engines touch our fabrics. Every centimetre is counted by the rhythm of artisan foot pedals."
      },
      {
        phase: "03. The People",
        title: "Artisan Guilds",
        desc: "Over 450 certified handloom families receive fair-wage compensation, healthcare, and legacy craft succession."
      },
      {
        phase: "04. The Fashion",
        title: "Contemporary Soul",
        desc: "Modern silhouettes designed for global living while respecting sacred heritage weaving geometry."
      }
    ]
  },
  social: {
    instagram: "https://www.instagram.com/loom_loft_/?hl=en",
    youtube: "https://www.youtube.com/@LoomLoft-Handloom",
    facebook: "https://www.facebook.com/Loomloft.net"
  }
};
