export const maxKids = 10;

export function parseKidBirthYears(value: unknown) {
  if (value === undefined) return undefined;

  const currentYear = new Date().getUTCFullYear();
  if (!Array.isArray(value) || value.length > maxKids || value.some(year =>
    year !== null && (!Number.isInteger(year) || year < 1 || year > currentYear)
  )) {
    throw createError({
      statusCode: 400,
      statusMessage: "Provide up to 50 valid birth years or null values.",
    });
  }

  return (value as (number | null)[]).map(year => {
    if (year === null) return null;
    const date = new Date(0);
    date.setUTCFullYear(year, 0, 1);
    return date;
  });
}
