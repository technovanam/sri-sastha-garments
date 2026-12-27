import React from "react";

/* Pictures of people wearing the clothes, in src/assets/models:
     <product id>-<colour number, from 0>.webp   standing
     <product id>-walk.webp                      walking, first colour (used on the ramp)
   These are AI-made. To use a real photo, cut out its background and save it under the same name. */
const files = import.meta.glob("../assets/models/*.webp", { eager: true, import: "default" });
export const wornSrc = (id, c = 0) => files[`../assets/models/${id}-${c}.webp`];

export function Worn({ id, c = 0, alt = "", className = "", eager = false, children, ...rest }) {
  return (
    <span className={"worn " + className} {...rest}>
      <img key={id + "-" + c} src={wornSrc(id, c)} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" draggable="false" />
      {children}
    </span>
  );
}
