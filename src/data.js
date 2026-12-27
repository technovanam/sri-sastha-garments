/* ------------------------------------------------------------------
   Sri Sastha Garments — wholesale kids' wear
   Edit this file to update your contact details, brands and products.
------------------------------------------------------------------- */

import boysPantSet from "./assets/boys-pant-set.png";

export const CONFIG = {
  name: "Sri Sastha Garments",
  short: "SSG",
  tagline: "Manufacturer and wholesaler",
  whatsapp: "919629798218", // WhatsApp number (country code, no +)
  phones: ["+91 96297 98218", "+91 98430 48218"],
  email: "srisasthagramentsss@gmail.com",
  gst: "33DSPBS1710R1ZH",
  address: ["11/1-6A, Thirumalai Nagar, 2nd Cross Street", "Nesavalar Colony, P.N. Road", "Tiruppur – 641602, Tamil Nadu"],
  city: "Tiruppur",
};

export const BRANDS = [
  { name: "SSG", tone: "#ff4a4f" },
  { name: "Ragendra Garments", tone: "#f4f2ec" },
  { name: "Vanitha", tone: "#f5b400" },
  { name: "Rohith", tone: "#7fb2e5" },
  { name: "Ragendra", tone: "#39a07a" },
  { name: "Kanishka", tone: "#a58be0" },
];

/* Colours: for sets, "top|bottom". Sizes, fabric and minimum order are editable defaults. */
export const PRODUCTS = [
  { id: 1, name: "Boys pant set", cat: "boys", group: "set", type: "tshirt+trackpant", sizes: ["20", "22", "24", "26", "28", "30", "32", "34", "36"], fabric: "Cotton hosiery", moq: "1 dozen", photo: boysPantSet, desc: "T-shirt with full-length pant. An everyday set for home, play and travel.", colors: ["#00a0e0|#3a1f20", "#9ec5e8|#1b2450", "#f2b632|#1f2328", "#e5e2da|#3a3f4a", "#e35d4f|#1b2450"] },
  { id: 2, name: "Boys 3/4 set", cat: "boys", group: "set", type: "tshirt+threequarter", sizes: ["20", "22", "24", "26", "28", "30", "32", "34", "36"], fabric: "Cotton hosiery", moq: "1 dozen", desc: "T-shirt with three-quarter pant. Cool and easy to move in for summer.", colors: ["#0f7c7a|#1f2328", "#d9d4c7|#1b2450", "#e35d4f|#3a3f4a"] },
  { id: 3, name: "Boys pant", cat: "boys", group: "pant", type: "trackpant", sizes: ["20", "22", "24", "26", "28", "30", "32", "34", "36"], fabric: "Cotton hosiery", moq: "1 dozen", desc: "Full-length pant with elastic waist and drawstring.", colors: ["#1b2450", "#1f2328", "#58606b", "#3c6e47"] },
  { id: 4, name: "Boys 3/4", cat: "boys", group: "threequarter", type: "threequarter", sizes: ["20", "22", "24", "26", "28", "30", "32", "34", "36"], fabric: "Cotton hosiery", moq: "1 dozen", desc: "Three-quarter pant with elastic waist and side pockets.", colors: ["#3a3f4a", "#1b2450", "#6b5a3e", "#7a1f2b"] },
  { id: 5, name: "Bermudas", cat: "boys", group: "bermuda", type: "bermuda", sizes: ["20", "22", "24", "26", "28", "30", "32", "34", "36"], fabric: "Cotton", moq: "1 dozen", desc: "Knee-length bermudas for everyday wear.", colors: ["#6b5a3e", "#1b2450", "#58606b", "#2f5d8a"] },
  { id: 6, name: "Ladies pant set", cat: "ladies", group: "set", type: "ladiestop+ladiespant", sizes: ["M", "L", "XL", "XXL", "3XL"], fabric: "Cotton / rayon", moq: "1 dozen", desc: "Top with matching pant. Comfortable for home and daily wear.", colors: ["#d63a6b|#1f2328", "#8e5cc2|#e8e3d9", "#0f7c7a|#1b2450", "#f08a5d|#3a3f4a"] },
  { id: 7, name: "Ladies pant", cat: "ladies", group: "pant", type: "ladiespant", sizes: ["M", "L", "XL", "XXL", "3XL"], fabric: "Cotton lycra", moq: "1 dozen", desc: "Straight-fit pant with elastic waist. Pairs with any top or kurti.", colors: ["#1f2328", "#e8e3d9", "#7a1f2b", "#1b2450"] },
  { id: 8, name: "Ladies top", cat: "ladies", group: "top", type: "ladiestop", sizes: ["M", "L", "XL", "XXL", "3XL"], fabric: "Rayon / cotton", moq: "1 dozen", desc: "Everyday top in printed and plain colours.", colors: ["#f08a5d", "#d63a6b", "#b7d8d6", "#fff4d6"] },
];

export const CATS = [
  { key: "all", label: "All" },
  { key: "boys", label: "Boys" },
  { key: "ladies", label: "Ladies" },
];

/* ---------------- Garment drawings ---------------- */
