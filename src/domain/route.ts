import type { ProductCategory, SubCategory } from "./product-category";
import type { MobileInvitationTheme } from "./theme";

const ROUTES = {
  home: "/",
  login: "/login",
  loginForCheckout: (productId: string) =>
    `/login?productId=${encodeURIComponent(productId)}`,
  signup: "/signup",
  findId: "/find-id",
  findPw: "/find-password",
  changePw: "/change-password",
  profile: "/my-profile",
  support: "/support",
  terms: "/terms",
  privacy: "/privacy",
  payment: {
    root: "/payment",
    checkout: (productId: string) =>
      `/payment?productId=${encodeURIComponent(productId)}`,
    result: "/payment/result",
    success: "/payment/success",
  },
  myOrders: {
    root: "/my-orders",
    detail: (orderId: string) => `/my-orders/${orderId}`,
  },
  myInvitations: {
    root: "/my-invitations",
    edit: (orderId: string) => `/my-invitations/${orderId}`,
    preview: (orderId: string) => `/my-invitations/${orderId}/preview`,
  },
  products: {
    root: "/products",
    search: "/products/search",
    byCategory: (category: ProductCategory) => `/products/${category}`,
    bySubCategory: (category: ProductCategory, subCategory: SubCategory) =>
      `/products/${category}/sub/${subCategory}`,
    detail: (category: ProductCategory, id: string) =>
      `/products/${category}/${id}`,
  },
  invitation: {
    detail: (publicKey: string) => `/invitations/${publicKey}`,
  },
  preview: {
    sample: "/preview/sample",
    sampleTheme: (theme: MobileInvitationTheme) => `/preview/sample/${theme}`,
    samplePublicKey: "sample",
  },
  admin: {
    dashboard: "/admin",
    orders: "/admin/orders",
    reviews: "/admin/reviews",
    users: "/admin/users",
    products: {
      root: "/admin/products",
      new: "/admin/products/new",
      edit: (productId: string) => `/admin/products/${productId}/edit`,
    },
    deletedProducts: "/admin/deleted-products",
  },
} as const;

export { ROUTES };
