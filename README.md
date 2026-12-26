# Sri Sastha Garments — Website

Website for Sri Sastha Garments, Tiruppur. Manufacturer and wholesaler of boys' and ladies' wear.
Built with React + Vite.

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

## Where to change things

| What                                        | File                              |
|---------------------------------------------|-----------------------------------|
| Phone numbers, WhatsApp, email, address, GST | `src/data.js` → `CONFIG`          |
| Brand names                                 | `src/data.js` → `BRANDS`          |
| Products (name, sizes, fabric, colours, MOQ) | `src/data.js` → `PRODUCTS`        |
| Page text (story, FAQs, terms, fabrics)     | `src/App.jsx`                     |
| Colours and fonts                           | `src/styles.css` (top of file)    |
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

Home · Collection · Product details · Brands · Fabrics · Manufacturing · Our story · Wholesale · Contact

Enquiries are sent to WhatsApp with the buyer's list filled in.
