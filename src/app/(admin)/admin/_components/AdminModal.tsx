"use client";

import { ProductEditDialog } from "../products/_components/ProductEditDialog";
import type {
  AdminModalPropsMap,
  AdminModalType,
} from "@/client/stores/slices/create-admin-modal-slice";
import { useAdminModalStore } from "@/client/stores/useAdminModalStore";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/ui/components/ui/dialog";
import { PremiumFeatureDialogSection } from "../premium-features/_components/PremiumFeatureDialogSection";

const modalCopy: Record<AdminModalType, { title: string; des: string }> = {
  "EDIT-PRODUCT": {
    title: "상품 수정",
    des: "상품 정보를 수정합니다.",
  },
  "EDIT-PREMIUMFEATURE": {
    title: "프리미엄 기능 수정",
    des: "프리미엄 기능 정보를 수정합니다.",
  },
};

const AdminModal = () => {
  const type = useAdminModalStore((state) => state.type);
  const open = useAdminModalStore((state) => state.isOpen);
  const close = useAdminModalStore((state) => state.closeModal);
  const props = useAdminModalStore((state) => state.props);

  if (!type) return null;

  const copy = modalCopy[type];

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.des}</DialogDescription>
        </DialogHeader>
        {type === "EDIT-PRODUCT" && (
          <ProductEditDialog
            {...(props as AdminModalPropsMap["EDIT-PRODUCT"])}
          />
        )}
        {type === "EDIT-PREMIUMFEATURE" && (
          <PremiumFeatureDialogSection
            {...(props as AdminModalPropsMap["EDIT-PREMIUMFEATURE"])}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

export { AdminModal };
