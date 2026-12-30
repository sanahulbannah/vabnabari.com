"use client";

import { useEffect } from "react";
import "aos/dist/aos.css";

export default function AosProvider() {
  useEffect(() => {
    let cancelled = false;

    const initAos = async () => {
      const AOS = (await import("aos")).default;

      if (cancelled) return;

      AOS.init({
        duration: 700,
        once: true,
        offset: 50,
      });
    };

    initAos();

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}