"use client";

import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";
import type { BarcodeSymbology } from "@/lib/types";

interface BarcodeSvgProps {
  value: string;
  symbology: BarcodeSymbology;
  height?: number;
  width?: number;
  fontSize?: number;
  className?: string;
}

export function BarcodeSvg({
  value,
  symbology,
  height = 54,
  width = 2,
  fontSize = 13,
  className = "",
}: BarcodeSvgProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const el = svgRef.current;
    if (!el || !value) return;

    const options = {
      lineColor: "#000000",
      background: "#FFFFFF",
      width,
      height,
      displayValue: true,
      fontSize,
      fontOptions: "bold",
      margin: 4,
    };

    try {
      JsBarcode(el, value, {
        ...options,
        format: symbology === "EAN13" ? "EAN13" : "CODE128",
      });
    } catch {
      try {
        JsBarcode(el, value, {
          ...options,
          format: "CODE128",
        });
      } catch {
        // Ignore invalid input mid-edit
      }
    }
  }, [value, symbology, height, width, fontSize]);

  return (
    <svg
      ref={svgRef}
      role="img"
      aria-label={`Barcode ${value}`}
      className={`max-w-full h-auto block mx-auto ${className}`}
    />
  );
}
