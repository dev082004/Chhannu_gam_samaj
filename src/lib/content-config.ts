/**
 * What admins can edit on /staff/content (ADM-8). Table and column names come only from this list,
 * never from the browser, so the generic editor cannot be pointed at members, staff or the history.
 */
import { EVENT_TYPES, PROGRAM_CATEGORIES, PROGRAM_STATUS, type Bi } from "./constants";

export type FieldType = "text" | "textarea" | "select" | "village" | "int" | "bool" | "date" | "datetime" | "url" | "link" | "image" | "slug" | "phone";
export type Field = { name: string; label: Bi; type: FieldType; required?: boolean; max?: number; options?: Record<string, Bi>; min?: number; maxInt?: number };
export type Entity = {
  table: string; label: Bi; key: "id" | "key"; idKind: "uuid" | "int" | "text"; titleCol: string; order: string;
  canCreate: boolean; canDelete: boolean; fields: Field[];
  /** Set for parts that belong to one row of another entity (an event's photos, a program's contacts).
   *  They are added and edited from the parent's page, never listed on their own. */
  parent?: { entity: string; col: string };
};

const L = (gu: string, en: string): Bi => ({ gu, en });
const both = (name: string, gu: string, en: string, type: FieldType = "text", max = 200, required = false): Field[] => [
  { name: `${name}_gu`, label: L(`${gu} (ગુજરાતી)`, `${en} (Gujarati)`), type, max, required },
  { name: `${name}_en`, label: L(`${gu} (English)`, `${en} (English)`), type, max },
];

export const ENTITIES: Record<string, Entity> = {
  events: {
    table: "events", label: L("કાર્યક્રમો", "Events"), key: "id", idKind: "uuid", titleCol: "title_gu", order: "starts_at DESC", canCreate: true, canDelete: true,
    fields: [
      { name: "slug", label: L("લિંક નામ (a-z, 0-9, -)", "Link name (a-z, 0-9, -)"), type: "slug", required: true, max: 80 },
      ...both("title", "શીર્ષક", "Title", "text", 200, true),
      { name: "type", label: L("પ્રકાર", "Type"), type: "select", options: EVENT_TYPES, required: true },
      { name: "starts_at", label: L("શરૂ", "Starts"), type: "datetime", required: true },
      { name: "ends_at", label: L("પૂરો", "Ends"), type: "datetime" },
      ...both("venue", "સ્થળ", "Venue"),
      { name: "village_id", label: L("ગામ", "Village"), type: "village" },
      { name: "map_url", label: L("નકશાની લિંક (https)", "Map link (https)"), type: "url", max: 500 },
      ...both("summary", "ટૂંકમાં", "Summary", "textarea", 600),
      ...both("body", "વિગત", "Details", "textarea", 8000),
      ...both("minutes", "મીટિંગની નોંધ", "Minutes", "textarea", 8000),
      { name: "cover_photo", label: L("ફોટો", "Photo"), type: "image" },
      { name: "published", label: L("પ્રકાશિત", "Published"), type: "bool" },
      { name: "show_on_home", label: L("હોમ પેજ પર", "On home page"), type: "bool" },
    ],
  },
  programs: {
    table: "programs", label: L("યોજનાઓ", "Programs"), key: "id", idKind: "uuid", titleCol: "title_gu", order: "sort_order, title_gu", canCreate: true, canDelete: true,
    fields: [
      { name: "slug", label: L("લિંક નામ (a-z, 0-9, -)", "Link name (a-z, 0-9, -)"), type: "slug", required: true, max: 80 },
      ...both("title", "શીર્ષક", "Title", "text", 200, true),
      { name: "category", label: L("વિભાગ", "Category"), type: "select", options: PROGRAM_CATEGORIES, required: true },
      ...both("summary", "ટૂંકમાં", "Summary", "textarea", 600),
      ...both("eligibility", "કોણ લઈ શકે", "Who can apply", "textarea", 2000),
      ...both("benefits", "લાભ", "Benefits", "textarea", 2000),
      ...both("how_to_apply", "કેવી રીતે અરજી કરવી", "How to apply", "textarea", 2000),
      ...both("documents", "દસ્તાવેજો", "Documents", "textarea", 2000),
      { name: "deadline", label: L("છેલ્લી તારીખ", "Deadline"), type: "date" },
      { name: "status", label: L("સ્થિતિ", "Status"), type: "select", options: PROGRAM_STATUS, required: true },
      { name: "sort_order", label: L("ક્રમ", "Order"), type: "int", min: 0, maxInt: 999 },
      { name: "published", label: L("પ્રકાશિત", "Published"), type: "bool" },
      { name: "show_on_home", label: L("હોમ પેજ પર", "On home page"), type: "bool" },
    ],
  },
  event_photos: {
    table: "event_photos", label: L("કાર્યક્રમના ફોટા", "Event photos"), key: "id", idKind: "uuid", titleCol: "caption_gu", order: "sort_order", canCreate: true, canDelete: true,
    parent: { entity: "events", col: "event_id" },
    fields: [
      { name: "path", label: L("ફોટો", "Photo"), type: "image", required: true },
      ...both("caption", "લખાણ", "Caption"),
      { name: "sort_order", label: L("ક્રમ", "Order"), type: "int", min: 0, maxInt: 999 },
    ],
  },
  program_contacts: {
    table: "program_contacts", label: L("યોજનાના સંપર્ક", "Program contacts"), key: "id", idKind: "uuid", titleCol: "name_gu", order: "sort_order", canCreate: true, canDelete: true,
    parent: { entity: "programs", col: "program_id" },
    fields: [
      ...both("name", "નામ", "Name", "text", 120, true),
      ...both("role", "હોદ્દો", "Role", "text", 120),
      { name: "phone", label: L("ફોન (જાહેર)", "Phone (public)"), type: "phone" },
      { name: "sort_order", label: L("ક્રમ", "Order"), type: "int", min: 0, maxInt: 99 },
    ],
  },
  carousel_slides: {
    table: "carousel_slides", label: L("હોમ પેજ ફોટા", "Home page photos"), key: "id", idKind: "uuid", titleCol: "caption_gu", order: "sort_order", canCreate: true, canDelete: true,
    fields: [
      { name: "image_path", label: L("ફોટો", "Photo"), type: "image", required: true },
      ...both("caption", "લખાણ", "Caption"),
      { name: "link_url", label: L("લિંક (સાઇટ પરનું પાનું, જેમ કે /events)", "Link (a page on this site, like /events)"), type: "link", max: 200 },
      { name: "sort_order", label: L("ક્રમ", "Order"), type: "int", min: 0, maxInt: 99 },
      { name: "active", label: L("ચાલુ", "Active"), type: "bool" },
    ],
  },
  representatives: {
    table: "representatives", label: L("ગામના પ્રતિનિધિ", "Village representatives"), key: "id", idKind: "uuid", titleCol: "name_gu", order: "village_id, sort_order", canCreate: true, canDelete: true,
    fields: [
      { name: "village_id", label: L("ગામ", "Village"), type: "village", required: true },
      { name: "zone_id", label: L("વિભાગ નંબર (હોય તો)", "Zone number (if any)"), type: "int", min: 1, maxInt: 99999 },
      ...both("name", "નામ", "Name", "text", 120, true),
      ...both("role", "હોદ્દો", "Role", "text", 120),
      { name: "phone", label: L("ફોન (જાહેર)", "Phone (public)"), type: "phone" },
      { name: "whatsapp", label: L("વોટ્સએપ (જાહેર)", "WhatsApp (public)"), type: "phone" },
      { name: "sort_order", label: L("ક્રમ", "Order"), type: "int", min: 0, maxInt: 99 },
      { name: "active", label: L("ચાલુ", "Active"), type: "bool" },
    ],
  },
  villages: {
    table: "villages", label: L("ગામો", "Villages"), key: "id", idKind: "int", titleCol: "name_gu", order: "is_active DESC, id", canCreate: false, canDelete: false,
    fields: [
      ...both("name", "નામ", "Name", "text", 80, true),
      { name: "is_active", label: L("સક્રિય", "Active"), type: "bool" },
      { name: "has_zones", label: L("વિભાગો છે", "Has zones"), type: "bool" },
    ],
  },
  zones: {
    table: "zones", label: L("ગામના વિભાગો", "Village zones"), key: "id", idKind: "int", titleCol: "name_gu", order: "village_id, sort_order", canCreate: true, canDelete: false,
    fields: [
      { name: "village_id", label: L("ગામ", "Village"), type: "village", required: true },
      ...both("name", "નામ", "Name", "text", 80, true),
      ...both("area_description", "વિસ્તાર", "Area", "textarea", 400),
      { name: "sort_order", label: L("ક્રમ", "Order"), type: "int", min: 0, maxInt: 99 },
    ],
  },
  site_settings: {
    table: "site_settings", label: L("સાઇટનું લખાણ", "Site text"), key: "key", idKind: "text", titleCol: "key", order: "key", canCreate: false, canDelete: false,
    fields: [{ name: "value", label: L("લખાણ", "Text"), type: "textarea", max: 4000 }],
  },
};

export const isEntity = (e: string): e is keyof typeof ENTITIES => Object.prototype.hasOwnProperty.call(ENTITIES, e);

/** Entities whose rows are parts of a row of `entity` (shown on its edit page). */
export const childrenOf = (entity: string) => Object.entries(ENTITIES).filter(([, v]) => v.parent?.entity === entity).map(([k]) => k);
