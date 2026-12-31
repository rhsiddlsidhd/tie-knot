import { definedFields } from "@/lib/defined-fields";
import { BasicInfoSection } from "./BasicInfoSection";
import { CoupleInfoSection } from "./CoupleInfoSection";
import { ParentsInfoSection } from "./ParentsInfoSection";
import { ImagesSection } from "./ImagesSection";
import { BottomActionBar } from "@/ui/components/organisms/BottomActionBar";
import { Progress } from "@/ui/components/ui/progress";
import { Save } from "lucide-react";
import type { useMobileInvitationForm } from "../_hooks/useMobileInvitationForm";

type MobileInvitationFormViewProps = ReturnType<typeof useMobileInvitationForm>;

const MobileInvitationFormView = ({
  data,
  banks,
  subwayStations,
  thumbnail,
  gallery,
  isUploading,
  uploadProgress,
  handleSubmit,
  orderId,
}: MobileInvitationFormViewProps) => {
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
