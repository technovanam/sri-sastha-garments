# Sri Sastha Garments — Website

Website for Sri Sastha Garments, Tiruppur. Manufacturer and wholesaler of boys' and ladies' wear.
Built with React + Vite, with 3D garments drawn by Three.js.

## Quick start (just view it)

Open `ready-to-upload/index.html` in any browser. That folder is the finished website and can be
uploaded as-is to any web hosting (Hostinger, GoDaddy, Netlify, Vercel, GitHub Pages, cPanel, etc.).

## Run and edit on your computer

1. Install Node.js (version 18 or newer) from https://nodejs.org
2. Open a terminal in this folder and run:

   ```
   npm install
   npm run dev
   ```

3. Open the link it shows (usually http://localhost:5173). Changes you save appear instantly.

## Build for upload

```
npm run build
```

This creates a `dist` folder. Upload everything inside `dist` to your hosting.

To refresh the `ready-to-upload` folder (one self-contained page that also opens by double-click), run
`npm run build:single`.

## Where to change things

| What                                        | File                              |
|---------------------------------------------|-----------------------------------|
| Phone numbers, WhatsApp, email, address, GST | `src/data.js` → `CONFIG`          |
| Brand names                                 | `src/data.js` → `BRANDS`          |
| Products (name, sizes, fabric, colours, MOQ) | `src/data.js` → `PRODUCTS`        |
| Page text (story, FAQs, terms, fabrics)     | `src/App.jsx`                     |
| 3D garment shapes (then run `npm run bake`) | `scripts/garment-shapes.mjs`      |
| 3D product viewer                          | `src/three/`                      |
| Background colour of each product           | `src/theme.js`                    |
| Fonts and basic colours                     | `src/styles.css` (top of file)    |
| Homepage sections                           | `src/components/`: `Intro.jsx`, `Ramp.jsx`, `MadeStory.jsx` (cut, stitch, check, pack), `MixStory.jsx`, `Rail.jsx` (clothes rail), `BrandWall.jsx` |
| Page change and mouse effects               | `src/motion.js`                   |
| Logo                                        | `src/assets/logo.png` and `public/logo.png` |

### Things to check before going live

- WhatsApp number in `CONFIG.whatsapp` (currently 96297 98218).
- Email spelling in `CONFIG.email`.
- Product sizes, fabrics and minimum orders in `PRODUCTS` (currently sample values).
- The "Our story" paragraph in `src/App.jsx` (search for "Replace this paragraph").

## Folder structure

```
sri-sastha-garments/
├── index.html              Page shell, fonts, SEO tags
├── package.json            Project settings
├── vite.config.js          Build settings
├── public/
│   ├── logo.png            Logo (transparent)
│   └── logo-original.png   Original logo file
├── src/
│   ├── main.jsx            Starts the app
│   ├── App.jsx             All pages and animations
│   ├── data.js             Your business details and products
│   ├── styles.css          Colours, fonts, layout, animations
│   ├── assets/logo.png     Logo used inside the site
│   └── components/
│       └── Garment.jsx     Garment illustrations
└── ready-to-upload/        Finished website, ready for hosting
```

## Pages

Home · Collection (each style opens its own details) · About us · Wholesale · Contact

Enquiries are sent to WhatsApp with the buyer's list filled in.

## People pictures

`src/assets/models/<product id>-<colour number, from 0>.webp` are AI-made pictures of people wearing the clothes. `<product id>-walk.webp` is the walking picture used on the homepage ramp. To use a real photo, remove its background and save it under the same name. If a colour has no picture, the site shows the 3D garment instead.

`<product id>-walk.mp4` in the same folder is the walking video. Each frame has the picture on the left half and its outline (white on black) on the right half, so it can play over any colour. Without a video, the site uses the still walking picture.

## Clothes and fabric pictures

- `src/assets/hang/<product id>-<colour number, from 0>.webp`: clothes on hangers, hook at the top centre, background removed. AI-made; replace with your own photos under the same names when you have them.
- `src/assets/fabric/`: fabric close-ups. `cloth.webp` is the plain cloth behind the brand labels.
- `src/assets/room.webp`: the wall and floor behind the clothes rail.
- `src/assets/cards/`: the pictures on the About us and Wholesale cards. AI-made.
