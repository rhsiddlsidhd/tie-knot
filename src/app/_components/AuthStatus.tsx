"use client";

import { useAuth } from "@/client/hooks/useAuth";
import { useLogout } from "../_hooks/useLogout";
import { AccountMenu } from "./AccountMenu";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { ROUTES } from "@/domain/route";
import { Button } from "@/ui/components/ui/button";
import { Skeleton } from "@/ui/components/ui/skeleton";

interface AuthStatusProps {
  isLoginRequired: boolean;
}

const AuthStatus = ({ isLoginRequired }: AuthStatusProps) => {
  const { session, isLoading, isError } = useAuth();
  const { logout } = useLogout();

  // 다시 시도하는 동안 isLoading이 켜져도 화면이 바뀌지 않게 실패를 먼저 본다.
  if (isError && isLoginRequired)
    return (
      <Button variant="ghost" size="sm" onClick={logout}>
        로그아웃
      </Button>
    );
  if (isLoading && !isError) return <Skeleton className="h-9 w-9 rounded-md" />;
  if (session) return <AccountMenu />;
  return (
    <LinkButton variant="ghost" size="sm" href={ROUTES.login}>
      로그인
    </LinkButton>
  );
};

export { AuthStatus };
