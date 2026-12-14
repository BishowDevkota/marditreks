/**
 * The company's registration and licence numbers, as published in the footer,
 * on the About page and in the Organization structured data.
 *
 * Entered in the admin (Page Manager → Footer → Licences), stored with the
 * footer's content (pageContent.footer.licences). A number left empty is not
 * shown anywhere, so nothing is printed until the real number is filled in.
 */

export type Licences = {
  companyRegistration?: string;
  tourismLicence?: string;
  taanMembership?: string;
  ntbRegistration?: string;
};

/** Each field with the label it is published under, in display order. */
export const LICENCE_FIELDS: { key: keyof Licences; label: string; issuer: string }[] = [
  { key: "companyRegistration", label: "Company Reg. No.", issuer: "Office of the Company Registrar, Government of Nepal" },
  { key: "tourismLicence", label: "Tourism Licence No.", issuer: "Department of Tourism, Government of Nepal" },
  { key: "ntbRegistration", label: "NTB Reg. No.", issuer: "Nepal Tourism Board" },
  { key: "taanMembership", label: "TAAN Member No.", issuer: "Trekking Agencies' Association of Nepal" },
];

/** The filled-in numbers, labelled, in display order. */
export function publishedLicences(licences: Licences | null | undefined): { key: keyof Licences; label: string; issuer: string; value: string }[] {
  if (!licences || typeof licences !== "object") return [];
  return LICENCE_FIELDS.flatMap((field) => {
    const value = typeof licences[field.key] === "string" ? licences[field.key]!.trim() : "";
    return value ? [{ ...field, value }] : [];
  });
}
