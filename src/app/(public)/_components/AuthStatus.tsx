"use client";

import { useAuth } from "@/client/hooks/useAuth";
import { AccountMenu } from "./AccountMenu";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { ROUTES } from "@/domain/route";
import { Skeleton } from "@/ui/components/ui/skeleton";

const AuthStatus = () => {
  const { session, isLoading } = useAuth();
  if (isLoading) return <Skeleton className="h-9 w-9 rounded-md" />;
  if (session) return <AccountMenu />;
  return (
    <LinkButton variant="ghost" size="sm" href={ROUTES.login}>
      로그인
    </LinkButton>
  );
};

export { AuthStatus };
