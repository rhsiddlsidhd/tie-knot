"use client";

import useSWR from "swr";
import { fetcher } from "@/client/fetcher";
import type { SubwayStationsResponse } from "@/domain/schemas/subway";

const useSubwayStations = () => {
  const { data, error, isLoading } = useSWR<SubwayStationsResponse>(
    "/api/subway",
    fetcher,
    { shouldRetryOnError: false },
  );

  return {
    subwayStations: data,
    isLoading,
    isError: error,
  };
};

export { useSubwayStations };
