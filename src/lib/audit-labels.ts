import type { Lang } from "./i18n";
import { ENTITIES } from "./content-config";

type Bi = { gu: string; en: string };

const ACTIONS: Record<string, Bi> = {
  approve: { gu: "મંજૂર કર્યું", en: "Approved" },
  auto_approved: { gu: "સીધું મંજૂર", en: "Approved directly" },
  reject: { gu: "નામંજૂર કર્યું", en: "Rejected" },
  needs_info: { gu: "વધુ માહિતી માગી", en: "Asked for more information" },
  reopen: { gu: "ફરી ખોલ્યું", en: "Reopened" },
  call_confirmed: { gu: "ફોનથી ખાતરી કરી", en: "Confirmed by phone" },
  entry_submitted: { gu: "કાગળનું ફોર્મ દાખલ કર્યું", en: "Paper form entered" },
  insert: { gu: "ઉમેર્યું", en: "Added" },
  update: { gu: "બદલ્યું", en: "Changed" },
  remove: { gu: "દૂર કર્યું", en: "Removed" },
  content_created: { gu: "ઉમેર્યું", en: "Added" },
  content_updated: { gu: "બદલ્યું", en: "Changed" },
  content_deleted: { gu: "કાઢી નાખ્યું", en: "Deleted" },
  login_password: { gu: "પાસવર્ડથી લૉગિન", en: "Signed in with password" },
  login_code: { gu: "કોડથી લૉગિન", en: "Signed in with code" },
  login_failed: { gu: "લૉગિન નિષ્ફળ", en: "Sign-in failed" },
  login_locked: { gu: "ખાતું થોડી વાર બંધ", en: "Account locked for a while" },
  login_code_failed: { gu: "ખોટો કોડ", en: "Wrong code" },
  password_changed: { gu: "પાસવર્ડ બદલ્યો", en: "Password changed" },
  password_change_failed: { gu: "પાસવર્ડ બદલી ન શકાયો", en: "Password change failed" },
  totp_enabled: { gu: "ઓથેન્ટિકેટર ચાલુ કર્યું", en: "Authenticator turned on" },
  staff_created: { gu: "સ્ટાફ ઉમેર્યો", en: "Staff added" },
  staff_updated: { gu: "સ્ટાફ બદલ્યો", en: "Staff changed" },
  staff_activated: { gu: "સ્ટાફ ચાલુ કર્યો", en: "Staff turned on" },
  staff_deactivated: { gu: "સ્ટાફ બંધ કર્યો", en: "Staff turned off" },
  staff_password_reset: { gu: "પાસવર્ડ રીસેટ", en: "Password reset" },
  staff_totp_reset: { gu: "ઓથેન્ટિકેટર રીસેટ", en: "Authenticator reset" },
  audit_exported: { gu: "ઇતિહાસ ડાઉનલોડ", en: "History exported" },
};

const OTHER_ENTITIES: Record<string, Bi> = {
  change_request: { gu: "વિનંતી", en: "Request" },
  staff: { gu: "સ્ટાફ", en: "Staff" },
  audit_log: { gu: "ઇતિહાસ", en: "History" },
  family: { gu: "પરિવાર", en: "Family" },
  member: { gu: "સભ્ય", en: "Member" },
  family_contacts: { gu: "પરિવારનો સંપર્ક", en: "Family contact" },
};

export function actionLabel(action: string, lang: Lang): string {
  if (action.startsWith("approve_refused_")) return lang === "gu" ? "મંજૂરી અટકી" : "Approval stopped";
  return ACTIONS[action]?.[lang] ?? action;
}

export function entityLabel(entity: string, lang: Lang): string {
  const fromContent = Object.values(ENTITIES).find((e) => e.table === entity)?.label;
  return (OTHER_ENTITIES[entity] ?? fromContent)?.[lang] ?? entity;
}
