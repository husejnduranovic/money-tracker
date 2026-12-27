/** "1.5" -> 1500 thousandths, so that no decimal numbers are used in calculations with money. */
export function toThousandths(quantity: string): number {
  const [whole = '', fraction = ''] = quantity.split('.');
  return Number(whole) * 1000 + Number(fraction.padEnd(3, '0'));
}
