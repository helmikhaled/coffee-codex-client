/** Text without accents, capitals and outer spaces, for comparing what people type. */
export const simplify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
