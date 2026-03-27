"use client";
import { StackProvider } from "@teamsparta/stack-core";
import "@teamsparta/stack-core/style.css";

export function Providers({ children }: { children: React.ReactNode }) {
  return <StackProvider theme="sccLight">{children}</StackProvider>;
}
