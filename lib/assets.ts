"use client";
import { useData } from "./console";
import type { Asset } from "./types";

/** Asset list from the backend, with lookups by contract and id. */
export function useAssets() {
  const { data } = useData<Asset[]>("/api/assets");
  const list = data ?? [];
  return {
    list,
    byContract: (c: string) => list.find((a) => a.contractId === c),
    byId: (id: string) => list.find((a) => a.id === id),
  };
}
