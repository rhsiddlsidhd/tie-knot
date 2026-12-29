import { Header } from "../_components/Header";

const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="bg-background flex min-h-screen w-full flex-col">
      <Header navigationType="MAIN" isLoginRequired />
      <main className="flex-1">
        <div className="container mx-auto px-4 pt-8 pb-20">{children}</div>
      </main>
    </div>
  );
};

export default Layout;
