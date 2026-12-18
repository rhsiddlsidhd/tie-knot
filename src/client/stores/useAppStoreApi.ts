import "client-only";

import { useContext } from "react";
import { AppStoreContext } from "./StoreProvider";

const useAppStoreApi = () => {
  const store = useContext(AppStoreContext);
  if (!store) throw new Error("StoreProvider is missing!");
  return store;
};

export { useAppStoreApi };
