import { Store } from "lucide-react";
import { useTranslations } from "next-intl";
import { StatusPage, statusLinkStyles } from "@/features/errors/status-page";
import { Link } from "@/i18n/navigation";

export default function StoreNotFound() {
  const t = useTranslations("status.storeNotFound");
  return (
    <StatusPage
      description={t("description")}
      icon={<Store size={22} />}
      title={t("title")}
    >
      <Link className={statusLinkStyles.primary} href="/stores">
        {t("back")}
      </Link>
    </StatusPage>
  );
}
