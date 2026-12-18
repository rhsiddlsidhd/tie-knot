import "client-only";

import { useContextState } from "../useContextState";
import { ProductFilterContext } from "./ProductFilterProvider";

const useProductFilter = () => useContextState(ProductFilterContext);

export { useProductFilter };
