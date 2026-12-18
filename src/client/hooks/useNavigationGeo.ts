"use client";

import { useEffect, useState } from "react";
import type { NullableCoordinates } from "@/domain/geo";
import { getCurrentCoordinates } from "@/client/integrations/geolocation/get-current-coordinates";
import { useKakaomapGeocode } from "./useKakaomapGeocode";

interface NavigationGeo {
  current: NullableCoordinates;
  target: NullableCoordinates;
}

const useNavigationGeo = (address: string): NavigationGeo => {
  const [current, setCurrent] = useState<NullableCoordinates>({
    lng: null,
    lat: null,
  });

  useEffect(() => {
    const fetchCurrentCoordinates = async () => {
      const coordinate = await getCurrentCoordinates();
      if (coordinate) {
        setCurrent(coordinate);
      }
    };

    fetchCurrentCoordinates();
  }, []);

  const target = useKakaomapGeocode(address);

  return { current, target };
};

export { useNavigationGeo, type NavigationGeo };
