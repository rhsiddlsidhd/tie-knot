import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/ui/components/ui/card";
import { formatInTimeZone, toZonedTime } from "date-fns-tz";
import { ComboboxField } from "./ComboboxField";
import { DateField } from "./DateField";
import { useDaumPopup } from "@/client/integrations/daum/useDaumPopup";
import { AddressField } from "@/ui/components/molecules/AddressField";
import { SwitchField } from "@/ui/components/molecules/SwitchField";
import { InputField } from "@/ui/components/molecules/InputField";

import { KST_TIMEZONE } from "@/lib/date";
import type { MobileInvitationContent } from "@/domain/mobile-invitation";
import type { SubwayStationsResponse } from "@/domain/schemas/subway";

interface BasicInfoSectionProps {
  data?: Pick<
    MobileInvitationContent,
    | "weddingDate"
    | "venue"
    | "address"
    | "addressDetail"
    | "subwayStation"
    | "guestbookEnabled"
  > | null;
  subwayStations?: SubwayStationsResponse;
}

const BasicInfoSection = ({ data, subwayStations }: BasicInfoSectionProps) => {
  const { address, handleDaumAddressPopup } = useDaumPopup();

  return (
    <Card>
      <CardHeader>
        <CardTitle>기본 정보</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-6 sm:grid-cols-2">
          {/* Date Picker */}
          <DateField
            id="weddingDate"
            name="wedding_date"
            {...(data?.weddingDate
              ? {
                  defaultValue: toZonedTime(data.weddingDate, KST_TIMEZONE),
                }
              : {})}
            required
          >
            결혼식 날짜
          </DateField>

          <InputField
            id="weddingTime"
            name="wedding_time"
            label="결혼식 시간"
            type="time"
            placeholder="결혼식 시간"
            defaultValue={
              data?.weddingDate
                ? formatInTimeZone(data.weddingDate, KST_TIMEZONE, "HH:mm")
                : ""
            }
            required
          />
        </div>

        {/* 예식장명 */}
        <InputField
          id="venueName"
          name="venue_name"
          label="예식장명"
          type="text"
          placeholder="예: 더 컨벤션 웨딩홀"
          defaultValue={data?.venue}
          required
        />

        {/* Address (+ 상세 주소는 AddressField 내부에서 함께 렌더) */}
        <AddressField
          address={address}
          onSearch={handleDaumAddressPopup}
          required
          name="venue"
          {...(data
            ? {
                defaultValue: data.address,
                addressDetailDefaultValue: data.addressDetail,
              }
            : {})}
        />

        {/* 인근 지하철 역 */}
        <ComboboxField
          id="subwayStation"
          name="subway_station"
          placeholder="지하철역 검색"
          {...(data?.subwayStation !== undefined
            ? { defaultValue: data.subwayStation }
            : {})}
          options={subwayStations ?? []}
        >
          인근 지하철 역
        </ComboboxField>

        {/* Guestbook Toggle */}
        <SwitchField
          id={"guestbookEnabled"}
          name={"guestbook_enabled"}
          label="방명록 사용"
          description="하객들이 축하 메시지를 남길 수 있습니다."
          {...(data ? { defaultChecked: data.guestbookEnabled } : {})}
        />
      </CardContent>
    </Card>
  );
};

export { BasicInfoSection };
