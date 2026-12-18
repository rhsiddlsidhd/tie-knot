import type { ComponentType } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/ui/components/ui/card";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { TypographySmall } from "@/ui/components/atoms/TypographySmall";
import { cn } from "@/core/utils/cn";

type TrendDirection = "up" | "down" | "flat";

const TREND_DIRECTION_CLASS: Record<TrendDirection, string> = {
  up: "text-primary",
  down: "text-destructive",
  flat: "text-muted-foreground",
};

interface DashboardStatCardProps {
  title: string;
  icon: ComponentType<{ className?: string }>;
  value: string;
  description: string;
  trend: { label: string; direction: TrendDirection } | null;
}

const DashboardStatCard = ({
  title,
  icon: Icon,
  value,
  description,
  trend,
}: DashboardStatCardProps) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between pb-2">
      <CardTitle className="text-muted-foreground text-sm font-medium">
        {title}
      </CardTitle>
      <Icon className="text-muted-foreground h-4 w-4" />
    </CardHeader>
    <CardContent>
      <div className="text-foreground mb-1 text-2xl font-bold">{value}</div>
      <TypographyMuted className="mb-1">{description}</TypographyMuted>
      {trend && (
        <TypographySmall
          className={cn(TREND_DIRECTION_CLASS[trend.direction], "font-medium")}
        >
          {trend.label}
        </TypographySmall>
      )}
    </CardContent>
  </Card>
);

export { DashboardStatCard };
