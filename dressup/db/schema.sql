-- DRESSUP · PostgreSQL. Compatible con Supabase, Neon, RDS o PGlite (desarrollo).
-- Toda tabla personal lleva user_id y una política RLS: la aplicación entra con el rol dressup_app
-- y fija app.user_id en cada transacción; sin ese valor no se ve ni se escribe ninguna fila.
DO $$ BEGIN CREATE ROLE dressup_app NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY, email text UNIQUE, password_hash text, guest boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS profiles (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, name text NOT NULL DEFAULT '', age_band text NOT NULL DEFAULT '', presentation text NOT NULL DEFAULT 'mixto', country text NOT NULL DEFAULT 'ES', language text NOT NULL DEFAULT 'es',
  styles text[] NOT NULL DEFAULT '{}', colors text[] NOT NULL DEFAULT '{}', avoid_colors text[] NOT NULL DEFAULT '{}', brands text[] NOT NULL DEFAULT '{}', stores text[] NOT NULL DEFAULT '{}', fits text[] NOT NULL DEFAULT '{}',
  city text NOT NULL DEFAULT '', city_lat double precision, city_lon double precision, manual_temp double precision, manual_rain boolean NOT NULL DEFAULT false,
  onboarded boolean NOT NULL DEFAULT false, notifications boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS shopping_prefs (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, budget double precision NOT NULL DEFAULT 150, categories text[] NOT NULL DEFAULT '{}', size_top text NOT NULL DEFAULT '', size_bottom text NOT NULL DEFAULT '', size_shoes text NOT NULL DEFAULT '',
  channel text NOT NULL DEFAULT 'ambas', places text NOT NULL DEFAULT '', use_location boolean NOT NULL DEFAULT false);

CREATE TABLE IF NOT EXISTS images (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind text NOT NULL CHECK (kind IN ('prenda','cuerpo','resultado')), mime text NOT NULL, bytes integer NOT NULL, expires_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS images_user ON images(user_id); CREATE INDEX IF NOT EXISTS images_expiry ON images(expires_at) WHERE expires_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS garments (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, name text NOT NULL, category text NOT NULL, color text NOT NULL, fabric text NOT NULL, pattern text NOT NULL, fit text NOT NULL, tags text[] NOT NULL DEFAULT '{}',
  warmth double precision NOT NULL, formality double precision NOT NULL, waterproof boolean NOT NULL DEFAULT false, shape text, brand text, price double precision, size text, notes text NOT NULL DEFAULT '', favorite boolean NOT NULL DEFAULT false,
  origin text NOT NULL, image_id text REFERENCES images(id) ON DELETE SET NULL, sample_key text, wear_count integer NOT NULL DEFAULT 0, last_worn date, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS garments_user_cat ON garments(user_id, category);

CREATE TABLE IF NOT EXISTS outfits (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, name text NOT NULL, garment_ids text[] NOT NULL, occasion text NOT NULL, notes text NOT NULL DEFAULT '', rationale text NOT NULL DEFAULT '', collection_ids text[] NOT NULL DEFAULT '{}', favorite boolean NOT NULL DEFAULT false, source text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS outfits_user ON outfits(user_id, created_at DESC); CREATE INDEX IF NOT EXISTS outfits_garments ON outfits USING gin(garment_ids);
CREATE TABLE IF NOT EXISTS collections (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, name text NOT NULL, kind text NOT NULL, garment_ids text[] NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS collections_user ON collections(user_id);
CREATE TABLE IF NOT EXISTS events (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, title text NOT NULL, occasion text NOT NULL, date date NOT NULL, time text NOT NULL DEFAULT '', notes text NOT NULL DEFAULT '', outfit_id text REFERENCES outfits(id) ON DELETE SET NULL, worn boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS events_user_date ON events(user_id, date);
CREATE TABLE IF NOT EXISTS wears (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, outfit_id text REFERENCES outfits(id) ON DELETE SET NULL, garment_ids text[] NOT NULL, date date NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS wears_user_date ON wears(user_id, date DESC);
CREATE TABLE IF NOT EXISTS feedback (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind text NOT NULL, target text NOT NULL, ref_id text NOT NULL, styles text[] NOT NULL DEFAULT '{}', colors text[] NOT NULL DEFAULT '{}', categories text[] NOT NULL DEFAULT '{}', fits text[] NOT NULL DEFAULT '{}', brands text[] NOT NULL DEFAULT '{}', pairs text[] NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS feedback_user ON feedback(user_id, created_at);
CREATE TABLE IF NOT EXISTS products (
  id text NOT NULL, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, name text NOT NULL, category text NOT NULL, color text NOT NULL, fabric text NOT NULL, pattern text NOT NULL, fit text NOT NULL, tags text[] NOT NULL DEFAULT '{}', warmth double precision NOT NULL, formality double precision NOT NULL, waterproof boolean NOT NULL DEFAULT false, shape text, brand text, price double precision,
  source text NOT NULL CHECK (source = 'verificado'), price_was double precision, currency text NOT NULL DEFAULT 'EUR', sizes text[], store text, url text, image_url text, availability text NOT NULL, checked_at timestamptz, sample_key text, description text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, id));
ALTER TABLE products ADD COLUMN IF NOT EXISTS feed text NOT NULL DEFAULT 'enlace';
ALTER TABLE products ADD COLUMN IF NOT EXISTS images text[] NOT NULL DEFAULT '{}';
ALTER TABLE products ADD COLUMN IF NOT EXISTS colors text[];
ALTER TABLE products ADD COLUMN IF NOT EXISTS material text;
ALTER TABLE products ADD COLUMN IF NOT EXISTS model3d text;
CREATE INDEX IF NOT EXISTS products_user ON products(user_id);
CREATE TABLE IF NOT EXISTS product_actions (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, product_id text NOT NULL, kind text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS product_actions_user ON product_actions(user_id);
CREATE TABLE IF NOT EXISTS purchases (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, product_id text NOT NULL, name text NOT NULL, price double precision, garment_id text REFERENCES garments(id) ON DELETE SET NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS purchases_user ON purchases(user_id);
CREATE TABLE IF NOT EXISTS body_profiles (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, height_cm double precision, chest_cm double precision, waist_cm double precision, hips_cm double precision, fit text NOT NULL DEFAULT 'regular', width double precision NOT NULL DEFAULT 1, length double precision NOT NULL DEFAULT 1, photo_id text REFERENCES images(id) ON DELETE SET NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS trips (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, destination text NOT NULL, "from" date NOT NULL, "to" date NOT NULL, temp_min double precision NOT NULL, temp_max double precision NOT NULL, rain boolean NOT NULL, activities text[] NOT NULL, max_pieces integer NOT NULL, piece_ids text[] NOT NULL, days jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS trips_user ON trips(user_id);
CREATE TABLE IF NOT EXISTS consents (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind text NOT NULL, granted boolean NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS consents_user ON consents(user_id, created_at);
CREATE TABLE IF NOT EXISTS challenges (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, challenge_id text NOT NULL, status text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS challenges_user ON challenges(user_id);
CREATE TABLE IF NOT EXISTS conversations (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, title text NOT NULL, turns jsonb NOT NULL, context jsonb, constraints jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS conversations_user ON conversations(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS garment_models (
  id text PRIMARY KEY REFERENCES garments(id) ON DELETE CASCADE, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, engine text NOT NULL, back_image_id text REFERENCES images(id) ON DELETE SET NULL, side_image_id text REFERENCES images(id) ON DELETE SET NULL, length_cm double precision, depth double precision NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS garment_models_user ON garment_models(user_id);
-- Índice común de productos reales. Solo datos públicos de tiendas: sin user_id ni acceso para el rol de las personas.
CREATE TABLE IF NOT EXISTS catalog_index (id text PRIMARY KEY, source text NOT NULL, item jsonb NOT NULL, checked_at timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS catalog_index_checked ON catalog_index(checked_at);

GRANT USAGE ON SCHEMA public TO dressup_app;
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','shopping_prefs','images','garments','outfits','collections','events','wears','feedback','products','product_actions','purchases','body_profiles','trips','consents','challenges','conversations','garment_models'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t); EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS propietario ON %I', t);
    EXECUTE format('CREATE POLICY propietario ON %I TO dressup_app USING (user_id = current_setting(''app.user_id'', true)) WITH CHECK (user_id = current_setting(''app.user_id'', true))', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO dressup_app', t);
  END LOOP; END $$;
