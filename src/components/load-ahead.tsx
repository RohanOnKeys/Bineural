"use client";

import { useEffect } from "react";
import { kept } from "@/lib/kept";

const EVERYWHERE = [
  "blue-noise.png",
  "platform.webp",
  "about.webp",
  "sambhab.webp",
  "rohan.webp",
  "folds-field.png",
  "banner-calibrate.webp",
  "banner-decode.webp",
  "banner-encode.webp",
  "card-fox.webp",
  "card-porpoise.webp",
  "card-cat.webp",
];
const WIDE = ["mri-stage.png", "mri-head-wide.png"];
const PHONE = ["mri-stage-up.png", "mri-head.png"];

/** Once the page you arrived on is up, quietly fetches the other pages' pictures, so every page after it opens whole. */
export function LoadAhead() {
  useEffect(() => {
    const link = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (link?.saveData) return;
    const go = () => {
      const phone = window.matchMedia("(width < 768px)").matches;
      for (const film of ["neurons.mp4", "band.mp4"])
        fetch(`/plates/${film}`, { priority: "low" }).then((r) => r.blob()).catch(() => {}); // into the browser's cache
      for (const name of [...(phone ? PHONE : WIDE), ...EVERYWHERE]) kept(`/plates/${name}`, true);
    };
    if (document.readyState === "complete") {
      go();
      return;
    }
    window.addEventListener("load", go, { once: true });
    return () => window.removeEventListener("load", go);
  }, []);
  return null;
}
