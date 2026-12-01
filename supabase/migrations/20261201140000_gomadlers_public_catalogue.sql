ALTER TABLE public.trips
  ADD COLUMN IF NOT EXISTS starting_price_inr integer
  CHECK (starting_price_inr IS NULL OR starting_price_inr >= 0);

INSERT INTO public.trips (
  slug, code, title, destination, region, category, duration_label, nights,
  difficulty, cover_image_url, short_description, detailed_description,
  highlights, itinerary, inclusions, exclusions, things_to_carry, faq,
  starting_price_inr, published
) VALUES
(
  'shivagange-sunrise-trek', 'SH', 'Shivagange Sunrise Trek',
  'Shivagange, Karnataka', 'Tumakuru District', 'Trek', '1 Night / 1 Day', 1,
  'Easy to moderate',
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=85',
  'An overnight sunrise trek from Bengaluru.',
  'Join a guided overnight climb to Shivagange for rocky steps and permitted viewpoints at sunrise. Weather and access can affect the viewpoint experience.',
  ARRAY['Shivagange hill trails', 'Rocky steps', 'Permitted hilltop viewpoints', 'Sunrise views'],
  '[]'::jsonb, '{}'::text[], ARRAY['Breakfast is self-funded'], '{}'::text[], '[]'::jsonb,
  699, true
),
(
  'ramdevara-betta-shivanasamudra-talakadu', 'RA', 'Ramdevara Betta, Shivanasamudra & Talakadu Day Trip',
  'Ramdevara Betta, Shivanasamudra & Talakadu, Karnataka', 'Ramanagara and Mandya Districts', 'Weekend escape', '1 Day', 0,
  'Easy',
  'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1400&q=85',
  'A one-day hill, waterfall and heritage escape.',
  'Combine a hill walk at Ramdevara Betta with a visit to the Gaganachukki Falls viewpoint and the heritage town of Talakadu.',
  ARRAY['Ramdevara Betta hill walk', 'Gaganachukki Falls viewpoint', 'Talakadu heritage town'],
  '[]'::jsonb, '{}'::text[], '{}'::text[], '{}'::text[], '[]'::jsonb,
  1199, true
),
(
  'gokarna-murudeshwar-honnavar', 'GK', 'Gokarna, Murudeshwar & Honnavar Coastal Trip',
  'Gokarna, Murudeshwar & Honnavar, Karnataka', 'Uttara Kannada District', 'Coastal', '3 sightseeing days / 4 nights', 4,
  'Easy',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=85',
  'Coastal sightseeing across three destinations.',
  'Explore Gokarna beaches, Yana Caves and Vibhooti Falls, with visits to Mirjan Fort, Murudeshwar Temple and Honnavar backwaters.',
  ARRAY['Gokarna beaches', 'Yana Caves', 'Vibhooti Falls', 'Mirjan Fort', 'Murudeshwar Temple', 'Honnavar backwaters'],
  '[]'::jsonb, '{}'::text[], '{}'::text[], '{}'::text[], '[]'::jsonb,
  5500, true
),
(
  'hampi-badami-aihole-pattadakal', 'HB', 'Hampi, Badami, Aihole & Pattadakal Heritage Tour',
  'Hampi, Badami, Aihole & Pattadakal, Karnataka', 'Karnataka Heritage Circuit', 'Culture', '3 sightseeing days / 4 nights', 4,
  'Easy',
  'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1400&q=85',
  'A heritage circuit through Karnataka’s ancient sites.',
  'Explore Vijayanagara-era Hampi, climb Anjanadri Betta, take a Tungabhadra coracle ride and visit the cave temples of Badami.',
  ARRAY['Hampi heritage sites', 'Anjanadri Betta', 'Tungabhadra coracle ride', 'Badami cave temples', 'Aihole', 'Pattadakal'],
  '[]'::jsonb, '{}'::text[], '{}'::text[], '{}'::text[], '[]'::jsonb,
  6200, true
),
(
  'kodaikanal-backpacking', 'KD', 'Kodaikanal Backpacking Trip',
  'Kodaikanal, Tamil Nadu', 'Dindigul District', 'Weekend escape', '3 sightseeing days / 4 nights', 4,
  'All levels',
  'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1400&q=85',
  'Hill-station backpacking with viewpoints and lake walks.',
  'Discover Kodaikanal viewpoints, forests, waterfalls and hill villages, with stops including Coaker’s Walk, Pillar Rocks and Kodaikanal Lake.',
  ARRAY['Silver Cascade Falls', 'Moir Point', 'Pine Forest', 'Guna Caves', 'Pillar Rocks', 'Coaker’s Walk', 'Kodaikanal Lake'],
  '[]'::jsonb, '{}'::text[], '{}'::text[], '{}'::text[], '[]'::jsonb,
  6200, true
),
(
  'munnar-backpacking', 'MN', 'Munnar Backpacking Trip',
  'Munnar, Kerala', 'Idukki District', 'Weekend escape', '3 sightseeing days with overnight travel', 0,
  'Easy',
  'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1400&q=85',
  'A misty hill escape with tea-country and jeep safari.',
  'Spend three sightseeing days in Munnar with a Phantom Hills sunset walk, tea-country viewpoints and a Kolukkumalai jeep safari.',
  ARRAY['Phantom Hills sunset walk', 'Tea-country viewpoints', 'Kolukkumalai jeep safari'],
  '[]'::jsonb, '{}'::text[], '{}'::text[], '{}'::text[], '[]'::jsonb,
  7100, true
)
ON CONFLICT (slug) DO NOTHING;
