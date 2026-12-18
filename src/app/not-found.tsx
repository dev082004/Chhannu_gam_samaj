import Link from "next/link";
import { getT } from "@/lib/i18n";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <>
      <h1>{t("not_found_title")}</h1>
      <p>{t("not_found_text")}</p>
      <p><Link className="btn" href="/">{t("go_home")}</Link></p>
    </>
  );
}
