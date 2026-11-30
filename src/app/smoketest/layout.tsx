import { notFound } from "next/navigation";

/**
 * /smoketest 僅供本機／開發環境手動協作測試使用。
 * 正式環境（NODE_ENV === "production"）一律回 404，避免測試資料寫入正式 DB。
 */
export default function SmokeTestLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return <>{children}</>;
}
