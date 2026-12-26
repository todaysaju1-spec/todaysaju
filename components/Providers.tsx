"use client";

import { createContext, useContext, type ReactNode } from "react";
import { ToastProvider } from "./ToastProvider";

const HanokContext = createContext(false);
export const useHanok = () => useContext(HanokContext);

export default function Providers({ children, hanok }: { children: ReactNode; hanok: boolean }) {
  return <HanokContext.Provider value={hanok}><ToastProvider>{children}</ToastProvider></HanokContext.Provider>;
}
