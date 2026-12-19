import { definedFields } from "@/lib/defined-fields";
import { BasicInfoSection } from "./BasicInfoSection";
import { CoupleInfoSection } from "./CoupleInfoSection";
import { ParentsInfoSection } from "./ParentsInfoSection";
import { ImagesSection } from "./ImagesSection";
import { BottomActionBar } from "@/ui/components/organisms/BottomActionBar";
import { Progress } from "@/ui/components/ui/progress";
import { Skeleton } from "@/ui/components/ui/skeleton";
import { Save } from "lucide-react";
import type { useMobileInvitationForm } from "../_hooks/useMobileInvitationForm";

type MobileInvitationFormViewProps = ReturnType<
  typeof useMobileInvitationForm
> & {
  type: "create" | "edit";
};

const MobileInvitationFormView = ({
  type,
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
}: MobileInvitationFormViewProps) => {
  if (type === "edit" && isLoading)
    return (
      <div className="space-y-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="space-y-4 rounded-lg border p-6">
            <Skeleton className="h-5 w-32" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
    );

  const accountProps = definedFields({ data, banks });
  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      {orderId && <input type="hidden" name="orderId" value={orderId} />}

      <BasicInfoSection {...definedFields({ data, subwayStations })} />
      <CoupleInfoSection {...accountProps} />
      <ParentsInfoSection {...accountProps} />
      <ImagesSection thumbnail={thumbnail} gallery={gallery} />

      {isUploading && <Progress value={uploadProgress} />}

      <BottomActionBar>
        <Save className="mr-2 aspect-square w-5" />
        저장하기
      </BottomActionBar>
    </form>
  );
};

export { MobileInvitationFormView };
