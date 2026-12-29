import { Suspense } from "react";
import { AuthStatus } from "./AuthStatus";
import { HeaderNavigationMenu } from "./HeaderNavigationMenu";
import { SheetAccountList } from "./SheetAccountList";
import { SheetPanel } from "./SheetPanel";
import { SheetNavigationList } from "./SheetNavigationList";
import { Search } from "lucide-react";
import { ROUTES } from "@/domain/route";
import { NAVIGATION_BY_TYPE, type NavigationItem } from "@/domain/navigation";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { Logo } from "@/ui/components/atoms/Logo";

const SEARCH_NAVIGATION_ITEM: NavigationItem = {
  id: "search",
  label: "상품 검색",
  href: ROUTES.search,
};

interface HeaderProps {
  /** 로그인해야 쓸 수 있는 화면인지. 로그인 상태를 조회하지 못했을 때 보여줄 항목을 정한다. */
  isLoginRequired: boolean;
}

const Header = ({ isLoginRequired }: HeaderProps) => {
  const { groups, links } = NAVIGATION_BY_TYPE.MAIN;

  return (
    <header className="bg-background/80 border-border sticky top-0 right-0 left-0 z-50 w-full border-b backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-4">
          <SheetPanel hiddenFrom="lg">
            {/* useSearchParams는 프리렌더 중 가장 가까운 Suspense 경계까지를
                클라이언트 렌더로 떨어뜨린다 — 경계가 없으면 정적 라우트 빌드가
                깨진다(missing-suspense-with-csr-bailout). */}
            <Suspense fallback={null}>
              <SheetNavigationList
                groups={groups}
                links={[...links, SEARCH_NAVIGATION_ITEM]}
              />
            </Suspense>
            <SheetAccountList isLoginRequired={isLoginRequired} />
          </SheetPanel>
          <Logo />
          <HeaderNavigationMenu groups={groups} links={links} />
        </div>

        {/* 1024px 미만에서는 서랍이 검색과 내 계정을 맡는다. */}
        <div className="hidden items-center gap-4 lg:flex">
          <LinkButton
            variant="ghost"
            size="icon"
            aria-label={SEARCH_NAVIGATION_ITEM.label}
            href={SEARCH_NAVIGATION_ITEM.href}
          >
            <Search className="h-5 w-5" strokeWidth={1.5} />
          </LinkButton>
          <AuthStatus isLoginRequired={isLoginRequired} />
        </div>
      </div>
    </header>
  );
};

export { Header };
