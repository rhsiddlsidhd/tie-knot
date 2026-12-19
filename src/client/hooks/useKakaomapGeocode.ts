"use client";

import { useEffect } from "react";
import useSWR from "swr";
import { fetcher } from "@/client/fetcher";
import type { NullableCoordinates } from "@/domain/geo";
import type { KakaoMapResponse } from "@/domain/schemas/kakao-map";

const useKakaomapGeocode = (address: string): NullableCoordinates => {
  const trimmedAddress = address.trim();
  const swrKey = trimmedAddress
    ? `/api/kakao-map?address=${encodeURIComponent(trimmedAddress)}`
    : null;
  const { data, error } = useSWR(swrKey, (url: string) =>
    fetcher<KakaoMapResponse>(url),
  );

  useEffect(() => {
    if (!error) return;
    console.error(error.message);
  }, [error]);

  const document = data?.documents[0];

  return document
    ? { lat: Number(document.y), lng: Number(document.x) }
    : { lat: null, lng: null };
};

export { useKakaomapGeocode };
