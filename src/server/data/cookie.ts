import "server-only";
import type {
  RequestCookie,
  ResponseCookie,
} from "next/dist/compiled/@edge-runtime/cookies";
import { cookies } from "next/headers";

type CookieName = "token" | "entry" | "userEmail";

interface SetCookieArgs {
  value: string;
  name: CookieName;
  maxAge?: number;
  remember?: boolean;
}

const setCookie = async ({
  name,
  value,
  maxAge,
  remember,
}: SetCookieArgs): Promise<void> => {
  const store = await cookies();

  const baseOption: Partial<ResponseCookie> = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  };

  let expirationOptions: Partial<ResponseCookie> = {};

  if (maxAge) {
    expirationOptions = { maxAge };
  } else if (remember) {
    expirationOptions = { maxAge: 7 * 24 * 60 * 60 };
  }

  store.set(name, value, { ...baseOption, ...expirationOptions });
};

const getCookie = async (
  key: CookieName,
): Promise<RequestCookie | undefined> => {
  const store = await cookies();
  return store.get(key);
};

const deleteCookie = async (key: CookieName): Promise<void> => {
  const store = await cookies();
  store.delete(key);
};

export { getCookie, setCookie, deleteCookie };
