"use client";

import { useId } from "react";
import Link from "next/link";
import { LogIn, LogOut } from "lucide-react";
import { useAuth } from "@/client/hooks/useAuth";
import { buildUserNavigationItems } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { cn } from "@/lib/cn";
import { NavigationIcon } from "@/ui/components/atoms/NavigationIcon";
import { SheetClose } from "@/ui/components/ui/sheet";
import { Skeleton } from "@/ui/components/ui/skeleton";
import { useLogout } from "../_hooks/useLogout";

const itemClassName =
  "text-muted-foreground hover:text-foreground hover:bg-muted/50 flex w-full items-center gap-3 rounded-lg px-3 py-3.5 text-sm font-medium tracking-wide transition-colors";

interface SheetAccountListProps {
  isLoginRequired: boolean;
}

const SheetAccountList = ({ isLoginRequired }: SheetAccountListProps) => {
  const titleId = useId();
  const { session, isLoading, isError } = useAuth();
  const { logout } = useLogout();

  const renderItems = () => {
    // 다시 시도하는 동안 isLoading이 켜져도 화면이 바뀌지 않게 실패를 먼저 본다.
    if (isLoading && !isError) return <Skeleton className="mx-3 my-2 h-9" />;
    if (!session && !(isError && isLoginRequired))
      return (
        <SheetClose asChild>
          <Link href={ROUTES.login} className={itemClassName}>
            <LogIn className="size-4" />
            로그인
          </Link>
        </SheetClose>
      );
    return (
      <>
        {session &&
          buildUserNavigationItems(session.role).map((item) => (
            <SheetClose key={item.id} asChild>
              <Link href={item.href} className={itemClassName}>
                <NavigationIcon id={item.id} className="size-4" />
                {item.label}
              </Link>
            </SheetClose>
          ))}
        <SheetClose asChild>
          <button
            type="button"
            onClick={logout}
            className={cn(
              itemClassName,
              "text-destructive hover:text-destructive",
            )}
          >
            <LogOut className="size-4" />
            로그아웃
          </button>
        </SheetClose>
      </>
    );
  };

  return (
    <section
      aria-labelledby={titleId}
      className="border-border/40 mt-4 border-t px-4 py-4"
    >
      <h3
        id={titleId}
        className="text-muted-foreground px-3 pb-2 text-xs font-medium"
      >
        내 계정
      </h3>
      {renderItems()}
    </section>
  );
};

export { SheetAccountList };
