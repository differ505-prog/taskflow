import { notFound } from "next/navigation";

/**
 * /diag 僅供本機／開發環境診斷使用。
 * 正式環境（NODE_ENV === "production"）一律回 404，避免診斷資訊外洩。
 */
export default function DiagLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <>{children}</>;
}
