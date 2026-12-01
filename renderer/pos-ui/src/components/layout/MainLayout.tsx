import { useState, useCallback, useMemo } from "react";
import { Outlet } from "react-router-dom";
import {
  HeaderPropsContext,
  type HeaderProps,
} from "../../core/context/HeaderContext";

interface MainLayoutProps {
  onLogout?: () => void;
}

export default function MainLayout({ onLogout }: MainLayoutProps) {
  const [headerProps, setHeaderPropsState] = useState<HeaderProps>({});

  const setHeaderProps = useCallback(
    (props: HeaderProps | ((prev: HeaderProps) => HeaderProps)) => {
      setHeaderPropsState((prev) => {
        const nextProps =
          typeof props === "function" ? props(prev) : props || {};
        try {
          if (JSON.stringify(prev) === JSON.stringify(nextProps)) {
            return prev;
          }
        } catch (e) {
          // ignore stringify errors if non-serializable
        }
        return nextProps;
      });
    },
    [],
  );

  const headerContextValue = useMemo(
    () => ({
      headerProps,
      setHeaderProps,
    }),
    [headerProps, setHeaderProps],
  );

  return (
    <HeaderPropsContext.Provider value={headerContextValue}>
      <div className="h-screen w-screen overflow-hidden flex flex-col bg-slate-100">
        <Outlet context={{ onLogout }} />
      </div>
    </HeaderPropsContext.Provider>
  );
}
