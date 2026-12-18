"use client";

import { startTransition, useActionState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { saveMobileInvitationAction } from "@/server/actions/save-mobile-invitation-action";

import type { ApiResponse } from "@/domain/error";
import { useImageUpload } from "./useImageUpload";
import { useImageList } from "@/client/hooks/useImageList";
import { useFetchMobileInvitation } from "./useFetchMobileInvitation";
import { useBanks } from "@/client/hooks/useBanks";
import { useSubwayStations } from "./useSubwayStations";
import { ROUTES } from "@/domain/route";

const useMobileInvitationForm = () => {
  const router = useRouter();
  const { orderId } = useParams<{ orderId: string }>();

  const [state, action] = useActionState<
    ApiResponse<Record<string, string>>,
    FormData
  >(saveMobileInvitationAction, null);

  const { data, isLoading } = useFetchMobileInvitation(orderId);
  const { banks } = useBanks();
  const { subwayStations } = useSubwayStations();
  const thumbnail = useImageList(data?.thumbnailImages);
  const gallery = useImageList(data?.galleryImages);

  const { upload, uploadProgress, isUploading } = useImageUpload();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const imagePayload = {
      thumbnailImages: thumbnail.getUrls(),
      galleryImages: gallery.getUrls(),
    };

    const result = await upload(formData, imagePayload);
    if (!result) return;

    formData.set("thumbnailSource", JSON.stringify(result.thumbnailUrls));
    formData.set("gallerySource", JSON.stringify(result.galleryUrls));

    startTransition(() => action(formData));
  };

  useEffect(() => {
    if (!state) return;

    // 결제 이후 my-orders 흐름에서 채워지는 콘텐츠라, create/edit 모두 완료 후
    // my-orders로 돌아간다(payment로 다시 보내지 않는다).
    if (state && state.success === true && state.data.publicKey) {
      toast.success(state.data.message);
      router.push(ROUTES.myOrders.root);
    }
  }, [state, router]);

  return {
    data,
    isLoading,
    banks,
    subwayStations,
    thumbnail,
    gallery,
    isUploading,
    uploadProgress,
    handleSubmit,
    orderId,
  };
};

export { useMobileInvitationForm };
