-- ============================================================================
-- LoomLoft Brand Content Management System (Supabase PostgreSQL + RLS)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.brand_sections (
  section_key TEXT PRIMARY KEY,
  section_number INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  eyebrow TEXT NOT NULL DEFAULT '',
  heading TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  supporting_text TEXT NOT NULL DEFAULT '',
  cta_label TEXT NOT NULL DEFAULT '',
  cta_href TEXT NOT NULL DEFAULT '/products',
  media_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  collection_labels JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_visible BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('DRAFT', 'PUBLISHED')),
  draft_data JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.brand_sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published brand_sections" ON public.brand_sections;
CREATE POLICY "Public read published brand_sections"
  ON public.brand_sections
  FOR SELECT
  TO anon, authenticated
  USING (status = 'PUBLISHED');

INSERT INTO public.brand_sections (
  section_key, section_number, title, eyebrow, heading, description, supporting_text,
  cta_label, cta_href, media_urls, collection_labels, is_visible, display_order, status
) VALUES
(
  'section-01', 1, 'Six Moods', 'THE LOOMLOFT COLLECTIONS',
  'A Weave for Every You.',
  'Every occasion has a feeling. Every feeling deserves a beautiful drape. Discover handloom collections that bring tradition and personal style together.',
  '',
  'EXPLORE COLLECTIONS', '/collections',
  '["/images/collections/bridal-heritage.jpg","/images/collections/kanchipuram-classics.jpg","/images/collections/banarasi-elegance.jpg","/images/collections/festive-glow.jpg","/images/collections/zari-collection.jpg","/images/collections/everyday-grace.jpg"]'::jsonb,
  '["The Bridal Edit","Kanchipuram Heritage","Banarasi Stories","Festive Radiance","The Zari Edit","Everyday Elegance"]'::jsonb,
  true, 1, 'PUBLISHED'
),
(
  'section-02', 2, 'Try the Look', 'STYLED HEAD TO TOE',
  'An Entire Look. One Beautiful Story.',
  'Some things are simply better together. Explore thoughtfully styled looks and discover the little details that make an outfit unforgettable.',
  'From the drape to the finishing touches, find everything that completes your look.',
  'DISCOVER THE LOOK', '/collections',
  '["/images/collections/bridal-heritage.jpg","/images/collections/kanchipuram-classics.jpg","/images/collections/banarasi-elegance.jpg"]'::jsonb,
  '[]'::jsonb,
  true, 2, 'PUBLISHED'
),
(
  'section-03', 3, 'Pick a Silk', 'THE ART OF HANDLOOM',
  'Every Silk Has a Story.',
  'Feel the richness of silk. Discover intricate weaves, beautiful colours and details shaped by the art of handloom.',
  'Find the weave that speaks to you.',
  'FIND YOUR SILK', '/products',
  '[]'::jsonb, '[]'::jsonb,
  true, 3, 'PUBLISHED'
),
(
  'section-04', 4, 'Every Weave, on the Rail', 'THE LOOMLOFT RAIL',
  'A Little Something in Every Thread.',
  'From delicate textures to statement-making borders, explore a collection where every saree has its own character.',
  'Browse by colour, craft, occasion and the feeling you want to wear.',
  'EXPLORE THE RAIL', '/products',
  '[]'::jsonb, '[]'::jsonb,
  true, 4, 'PUBLISHED'
),
(
  'section-05', 5, 'Rack Product Spotlight', 'CURATED SPOTLIGHT',
  'Made to Be Remembered.',
  'Some details catch your eye. Others stay with you forever. Explore carefully selected sarees where colour, texture and craftsmanship come together.',
  'A closer look at the beauty woven into every drape.',
  'DISCOVER THE DETAILS', '/products',
  '["/images/collections/zari-collection.jpg","/images/collections/kanchipuram-classics.jpg"]'::jsonb,
  '[]'::jsonb,
  true, 5, 'PUBLISHED'
),
(
  'section-06', 6, 'Feel the Drape', 'THE BEAUTY OF HANDLOOM',
  'Not Just Worn. Felt.',
  'The gentle fall of silk. The quiet shimmer of zari. The movement of a drape that carries a story. Experience the beauty of handloom beyond the frame.',
  'Let the fabric speak for itself.',
  'EXPERIENCE THE FILM', '/collections',
  '["/images/collections/bridal-heritage.jpg"]'::jsonb,
  '[]'::jsonb,
  true, 6, 'PUBLISHED'
),
(
  'section-07', 7, 'Silk in Motion', 'LOOMLOFT EDITORIAL',
  'See the Beauty in Motion.',
  'A saree is more than a still photograph. Watch every fold, every flowing edge and every little detail come alive.',
  'A closer look at the way beautiful silk moves.',
  'WATCH THE STORIES', '/collections',
  '["/images/collections/bridal-heritage.jpg","/images/collections/festive-glow.jpg","/images/collections/zari-collection.jpg","/images/collections/banarasi-elegance.jpg","/images/collections/everyday-grace.jpg"]'::jsonb,
  '["The Bridal Edit","Festive Radiance","The Zari Edit","Banarasi Stories","Everyday Elegance"]'::jsonb,
  true, 7, 'PUBLISHED'
),
(
  'section-08', 8, 'Bridal Collection', 'THE BRIDAL ARCHIVE',
  'For the Moments That Last Forever.',
  'Some moments become memories for a lifetime. Make yours even more beautiful with timeless bridal silks, rich colours and exquisite traditional details.',
  'For beginnings, blessings and everything unforgettable.',
  'EXPLORE THE BRIDAL EDIT', '/collections/bridal-heritage',
  '["/images/collections/bridal-heritage.jpg"]'::jsonb,
  '[]'::jsonb,
  true, 8, 'PUBLISHED'
),
(
  'section-09', 9, 'Editorial Ticker', 'LOOMLOFT',
  'Editorial Ticker',
  '',
  '',
  '', '',
  '[]'::jsonb,
  '["WOVEN WITH HERITAGE","ROOTED IN TRADITION","MADE FOR EVERY MOMENT","THE BEAUTY OF HANDLOOM","ELEGANCE THAT ENDURES","EVERY THREAD TELLS A STORY"]'::jsonb,
  true, 9, 'PUBLISHED'
),
(
  'brand-intro', 10, 'Brand Introduction', 'QUALITY IN EVERY THREAD',
  'Tradition, Woven into Tomorrow.',
  'LOOMLOFT celebrates the beauty of Indian handloom through thoughtfully selected sarees, timeless designs and the stories behind every weave. We believe quality is not just something you see. It is something you feel, cherish and carry forward.',
  '',
  'OUR STORY', '/about',
  '[]'::jsonb,
  '["Authenticity","Quality","Elegance","Heritage"]'::jsonb,
  true, 10, 'PUBLISHED'
)
ON CONFLICT (section_key) DO NOTHING;
