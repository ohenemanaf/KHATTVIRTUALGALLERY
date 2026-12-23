# Managing Artworks in KhattVirtualGallery

You do **not** need to edit any 3D code to add, replace, or remove pictures. The Grand Mosque walls, the live Circular Rotunda, the Hall Directory, and the interactive Floorplan all update automatically from the data files below.

---

## 1. Where Pictures & Artwork Data Live

| What | File / Folder |
| --- | --- |
| **Gallery images** (JPG / PNG / WebP) | `apps/gallery/public/artworks/islamic-collection/` |
| **Gallery catalog & descriptions** (currently 50 works) | `apps/gallery/src/data/islamicCollection.json` |
| **Interwoven Arabic–English calligraphy works** (currently 14 works) | `apps/gallery/src/data/artworks.ts` |
| **Collection → color palette & hall rotation** | `apps/gallery/src/data/islamicHeritageArtworks.ts` |
| **3D wall placement slots** (66 dedicated slots + courtyard overflow) | `apps/gallery/src/three/artworkSlots.ts` |

> **Tip:** Files saved in `apps/gallery/public/artworks/islamic-collection/51.jpg` are automatically served at the URL `/artworks/islamic-collection/51.jpg` both locally and on Vercel.

---

## 2. How to Add a New Picture

1. **Copy your image** (JPG, PNG, or WebP) into:
   ```text
   apps/gallery/public/artworks/islamic-collection/
   ```
   Use a simple filename with no spaces, for example `51.jpg`.

2. **Open** `apps/gallery/src/data/islamicCollection.json` and add a new object to the bottom of the JSON array (remember to put a comma `,` after the previous `}`):
   ```json
   {
     "index": 51,
     "id": "custom_art_51",
     "slug": "my-new-islamic-artwork",
     "title": "My New Islamic Artwork",
     "arabicCollection": "الفن الإسلامي",
     "culture": "Contemporary",
     "dynasty": "",
     "period": "",
     "date": "2026",
     "medium": "Digital Calligraphy",
     "dimensions": "",
     "collection": "Iznik & Geometric Tiles",
     "imageUrl": "/artworks/islamic-collection/51.jpg",
     "metObjectId": 0,
     "sourceUrl": "",
     "creditLine": "Original Collection",
     "license": "All Rights Reserved"
   }
   ```
   Make sure `id` and `slug` are unique for every item.

### Collection Names & Built-In Frame Palettes

In `islamicHeritageArtworks.ts`, the following `collection` names automatically get curated museum palettes (any other name uses a warm ivory/emerald/gold default):

- `Iznik & Geometric Tiles`
- `Islamic Architecture & Panels`
- `Arabesque & Ornament`
- `Illuminated Manuscripts`
- `Classical Calligraphy`
- `Geometric Design`
- `Textiles & Carpets`

*(The gallery automatically rotates items evenly across the Mosque wings: `turquoise`, `royal-gold`, `ivory-minimalist`, and `night-exhibition`.)*

---

## 3. How to Replace an Existing Picture

1. Replace the image file inside `apps/gallery/public/artworks/islamic-collection/` using the **exact same filename** (for example, overwrite `07.jpg`).
2. If the title, date, or description also changed, update the matching entry in `apps/gallery/src/data/islamicCollection.json`.

> **Heads up about Vercel CDN caching:** Because `/artworks/*` is cached with `immutable` headers in `apps/gallery/vercel.json`, if you want returning visitors to immediately see a replaced image, give it a **new filename** (for example `07-v2.jpg`) and update `"imageUrl"` in `islamicCollection.json`.

---

## 4. How to Remove a Picture

1. Open `apps/gallery/src/data/islamicCollection.json`.
2. Delete that artwork's entire `{ ... }` block (and make sure there is no trailing comma left after the last item in the array).
3. *(Optional)* Delete the matching image file from `apps/gallery/public/artworks/islamic-collection/` to keep your repository and deployment smaller.

---

## 5. What Updates Automatically

- **Grand Mosque Walls (`artworkSlots.ts`)**: Every artwork gets its own unique, non-overlapping framed slot across **66 dedicated wall slots** (West/East sanctuary galleries, Qibla wings, South piers, and Courtyard Riwaqs). If you add more than 66 total artworks, extra slots are generated automatically along the courtyard walls.
- **Grand Circular Rotunda**: Automatically expands its circumference for any number of artworks (50, 100, 1,000+).
- **Hall Directory & Floorplan**: Automatically list every item from `islamicCollection.json` and `artworks.ts` and glide visitors straight to the frame when clicked.
- **Creation Studio (Temporary Live Additions)**: Visitors can also click **Create → Exhibit in Mosque** inside the running app to hang custom Arabic–English compositions without editing any files.

---

## 6. Preview Locally, Test & Publish to Vercel

### Preview locally
```powershell
cd "d:\all projects\khattvirtualgallery\apps\gallery"
npm run dev
```
Open `http://localhost:5173` and verify your new, replaced, or removed picture on the wall and in the Hall Directory.

### Build & run tests
```powershell
cd "d:\all projects\khattvirtualgallery\apps\gallery"
npm run build
npm test
```
> **If you change the total number of artworks** (currently **14 woven + 50 heritage = 64**), update the count check in `apps/gallery/src/three/artworkSlots.test.ts`:
> ```ts
> expect(combined.length).toBe(64); // change 64 to your new total
> ```

### Publish live to Vercel
Option A — **Deploy straight from terminal**:
```powershell
cd "d:\all projects\khattvirtualgallery\apps\gallery"
vercel deploy --prod
```

Option B — **Auto-deploy via GitHub** *(once **Root Directory = `apps/gallery`** is set in your Vercel project settings)*:
```powershell
cd "d:\all projects\khattvirtualgallery"
git add apps/gallery/public/artworks apps/gallery/src/data/islamicCollection.json
git commit -m "content: update gallery artworks"
git push origin master
```

---

## Quick Checklist Before Deploying

- [ ] Image file is inside `apps/gallery/public/artworks/islamic-collection/`
- [ ] `imageUrl` starts with `/artworks/islamic-collection/...` (no `/public/` prefix)
- [ ] JSON syntax is valid (commas between items, no trailing comma on the last item)
- [ ] `id` and `slug` are unique
- [ ] Replaced images use a new filename (e.g. `07-v2.jpg`) so browsers bypass CDN cache
- [ ] `npm run build` succeeds with 0 errors
