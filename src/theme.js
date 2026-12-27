/* Bold colour theme. One strong colour per style, in the same order as PRODUCTS in data.js.
   Text on every one of them is dark ink, so keep new colours bright, not dark. */
export const PAPERS = ["#ffc21a", "#ff7a5c", "#b9e534", "#4cb8ff", "#a996ff", "#35d6a0", "#ff7aa5", "#6ea0ff"];
/* Backgrounds for the "mix colours" story, one per boys' pant set colour. */
export const MIX_PAPERS = ["#ffc21a", "#ff7a5c", "#a996ff", "#35d6a0", "#6ea0ff"];
export const paperOf = (p) => PAPERS[(p.id - 1) % PAPERS.length];
