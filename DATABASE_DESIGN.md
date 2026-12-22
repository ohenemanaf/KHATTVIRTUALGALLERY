# Database Design

## 1. Engine & Strategy

- **Development**: SQLite 3 (zero-config local file).
- **Production**: PostgreSQL 16+ (JSONB indexing, concurrent writes).
- **ORM / Migrations**: SQLAlchemy 2.0 (async) + Alembic.

## 2. Core Entities

### `artworks`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Unique artwork identifier. |
| `slug` | `VARCHAR(128)` | UNIQUE, NOT NULL | URL-safe identifier. |
| `title_en` | `VARCHAR(255)` | NOT NULL | English title. |
| `title_ar` | `VARCHAR(255)` | NOT NULL | Arabic title. |
| `arabic_text` | `TEXT` | NOT NULL | Source Arabic string. |
| `english_text` | `TEXT` | NOT NULL | Source English string. |
| `contract_version` | `VARCHAR(16)` | NOT NULL, DEFAULT `'1.0'` | Schema version (`Artwork v1`). |
| `payload` | `JSONB` / `JSON` | NOT NULL | Full `Artwork v1` JSON (SVG, layers, bounds, style). |
| `is_published` | `BOOLEAN` | NOT NULL, DEFAULT `false` | Publicly visible in gallery. |
| `created_at` | `TIMESTAMP` | NOT NULL | Creation timestamp (UTC). |
| `updated_at` | `TIMESTAMP` | NOT NULL | Last modification timestamp (UTC). |

### `exhibitions`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Unique exhibition identifier. |
| `slug` | `VARCHAR(128)` | UNIQUE, NOT NULL | URL-safe identifier. |
| `title` | `VARCHAR(255)` | NOT NULL | Exhibition name. |
| `description` | `TEXT` | NOT NULL | Curatorial statement. |
| `is_active` | `BOOLEAN` | NOT NULL, DEFAULT `true` | Active exhibition flag. |

### `exhibition_placements`
Maps artworks to physical 3D slots in the virtual museum.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK | Placement ID. |
| `exhibition_id` | `UUID` | FK -> `exhibitions.id` | Parent exhibition. |
| `artwork_id` | `UUID` | FK -> `artworks.id` | Placed artwork. |
| `slot_code` | `VARCHAR(64)` | NOT NULL | 3D wall/plinth slot ID (e.g., `NORTH_BAY_01`). |
| `display_order` | `INTEGER` | NOT NULL | Ordering within the gallery tour. |

## 3. Indexing Strategy
- Unique indexes on `artworks.slug` and `exhibitions.slug`.
- Composite unique index on `(exhibition_id, slot_code)` to prevent double-booking a 3D wall slot.
- GIN index on `artworks.payload` (PostgreSQL) for future metadata/style queries.
