import "client-only";

import { useContextState } from "../useContextState";
import { GuestbookDemoContext } from "./GuestbookDemoProvider";

const useGuestbookDemo = () => useContextState(GuestbookDemoContext);

export { useGuestbookDemo };
