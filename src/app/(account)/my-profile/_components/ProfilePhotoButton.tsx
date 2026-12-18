"use client";
import { Camera } from "lucide-react";
import { Button } from "@/ui/components/ui/button";

const ProfilePhotoButton = () => (
  <div className="flex items-center gap-4">
    <div className="bg-muted flex h-18 w-18 shrink-0 items-center justify-center rounded-full">
      <Camera className="text-muted-foreground h-6 w-6" />
    </div>
    {/* User 모델에 프로필 이미지 필드가 아직 없다 — 저장할 곳이 없으므로 준비중 안내만. */}
    <Button
      type="button"
      variant="outline"
      onClick={() => alert("프로필 사진 변경 기능은 준비 중입니다")}
    >
      사진 변경
    </Button>
  </div>
);

export { ProfilePhotoButton };
