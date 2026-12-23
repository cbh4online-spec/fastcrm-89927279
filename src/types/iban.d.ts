declare module "iban" {
  const IBAN: {
    isValid(iban: string): boolean;
    electronicFormat(iban: string): string;
    printFormat(iban: string, separator?: string): string;
    toBBAN(iban: string, separator?: string): string;
    fromBBAN(countryCode: string, bban: string): string;
    isValidBBAN(countryCode: string, bban: string): boolean;
    countries: Record<string, unknown>;
  };
  export default IBAN;
}
