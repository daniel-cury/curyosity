"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";

import RotatingEarth, { type GlobeCountry } from "@/components/ui/wireframe-dotted-globe";

export function GloboHome({ visitados }: { visitados: GlobeCountry[] }) {
  const router = useRouter();
  const irPara = useCallback((pais: GlobeCountry) => router.push(`/${pais.slug}`), [router]);
  return (
    <RotatingEarth
      visitados={visitados}
      onSelect={irPara}
      hint={null}
      className="absolute inset-0"
    />
  );
}
