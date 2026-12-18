"use server";

import { revalidatePath } from "next/cache";
import type { ApiResponse } from "@/domain/error";
import { ROUTES } from "@/domain/route";
import { actionError } from "@/boundary";
import { cancelPendingOrderForCurrentUser } from "@/services/order";

const cancelOrder = async (
  orderId: string,
): Promise<ApiResponse<{ orderId: string }>> => {
  try {
    await cancelPendingOrderForCurrentUser(orderId);
    revalidatePath(ROUTES.myOrders.root);
    return { success: true, data: { orderId } };
  } catch (error) {
    return actionError(error);
  }
};

export { cancelOrder };
