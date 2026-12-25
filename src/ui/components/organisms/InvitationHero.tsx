import { Calendar, MapPin } from "lucide-react";
import { formatInTimeZone } from "date-fns-tz";
import { ko } from "date-fns/locale";
import { AppImage } from "@/ui/components/atoms/AppImage";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { ScrollIndicator } from "@/ui/components/molecules/ScrollIndicator";

interface InvitationHeroProps {
  groomName: string;
  brideName: string;
  weddingDate: Date;
  venueName: string;
  address: string;
  addressDetail?: string;
  thumbnailImage: string;
}

const InvitationHero = ({
  groomName,
  brideName,
  weddingDate,
  venueName,
  address,
  addressDetail,
  thumbnailImage,
}: InvitationHeroProps) => {
  const isOnTheHour =
    formatInTimeZone(weddingDate, "Asia/Seoul", "mm") === "00";

  return (
    <section className="relative flex h-screen items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0">
        <AppImage
          src={thumbnailImage}
          alt="inivitation main Thumbnail"
          sizes="(max-width: 768px) 100vw, 512px"
          loading="eager"
        />
        <div className="absolute inset-0 bg-black/40" />
      </div>

      {/* Content */}
      <div className="relative z-10 px-4 text-center text-white">
        <div className="mb-12">
          <TypographyMuted className="mb-4 text-xs font-light tracking-[0.4em] text-white/80 uppercase">
            Wedding Invitation
          </TypographyMuted>
          <TypographyH1 className="mb-6 text-5xl leading-tight font-[var(--font-NotoSerif)] text-white md:text-7xl">
            {groomName}{" "}
            <span className="mx-2 text-2xl font-[var(--font-NotoSansKR)] font-light opacity-70 md:text-4xl">
              &
            </span>{" "}
            {brideName}
          </TypographyH1>
        </div>

        <div className="space-y-5 text-lg font-light tracking-wide">
          <div className="flex items-center justify-center gap-2">
            <Calendar className="h-4 w-4 opacity-80" />
            <span>
              {formatInTimeZone(
                weddingDate,
                "Asia/Seoul",
                isOnTheHour
                  ? "yyyy. MM. dd EEEE a h시"
                  : "yyyy. MM. dd EEEE a h시 mm분",
                { locale: ko },
              )}
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="text-sm opacity-80">
              <span>{address}</span>
              {addressDetail && <span className="ml-1.5">{addressDetail}</span>}
            </div>
            <div className="flex items-center justify-center gap-2">
              <MapPin className="h-4 w-4 opacity-80" />
              <span className="font-medium">{venueName}</span>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <ScrollIndicator />
      </div>
    </section>
  );
};

export { InvitationHero };
