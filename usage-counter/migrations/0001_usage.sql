CREATE TABLE IF NOT EXISTS usage_totals (
  tool TEXT PRIMARY KEY CHECK (tool IN (
    'pixel_art', 'pixel_art_3d', 'image_compression', 'image_resize',
    'image_conversion', 'image_crop', 'favicon_generation', 'pdf_conversion',
    'pdf_compression', 'pdf_merge', 'pdf_extraction'
  )),
  total INTEGER NOT NULL DEFAULT 0 CHECK (total >= 0)
);

INSERT OR IGNORE INTO usage_totals (tool, total) VALUES
  ('pixel_art', 0), ('pixel_art_3d', 0), ('image_compression', 0),
  ('image_resize', 0), ('image_conversion', 0), ('image_crop', 0),
  ('favicon_generation', 0), ('pdf_conversion', 0), ('pdf_compression', 0),
  ('pdf_merge', 0), ('pdf_extraction', 0);
