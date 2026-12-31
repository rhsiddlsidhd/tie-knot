import "client-only";

import type { ProductFilterAction, ProductFilterState } from "./type";

const initialFilterState: ProductFilterState = {
  keyword: "",
  isOpen: false,
  sortBy: "RECOMMENDED",
  price: "ALL",
};

const filterReducer = (
  state: ProductFilterState,
  action: ProductFilterAction,
): ProductFilterState => {
  switch (action.type) {
    case "CHANGE_KEYWORD":
      return {
        ...state,
        keyword: action.payload,
      };

    case "OPEN_SUGGESTIONS":
      return {
        ...state,
        isOpen: true,
      };
    case "CLOSE_SUGGESTIONS":
      return {
        ...state,
        isOpen: false,
      };
    case "SELECT_SORT_BY":
      return {
        ...state,
        sortBy: action.payload,
      };
    case "SELECT_PRICE":
      return {
        ...state,
        price: action.payload,
      };

    case "CLEAR_DETAIL_FILTER":
      return {
        ...state,
        price: "ALL",
      };

    case "RESET_ALL":
      return { ...initialFilterState };

    default:
      return state;
  }
};

export { initialFilterState, filterReducer };
