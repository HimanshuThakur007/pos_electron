import { createContext } from "react";

export interface HeaderProps {
  [key: string]: any;
}

export const HeaderPropsContext = createContext<{
  headerProps?: HeaderProps;
  setHeaderProps: React.Dispatch<React.SetStateAction<any>>;
} | null>(null);

export default HeaderPropsContext;
