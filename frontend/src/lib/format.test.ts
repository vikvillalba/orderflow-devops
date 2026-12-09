import { parseAmount } from './format';

describe('parseAmount', () => {
  it.each([
    ['150', 150],
    ['150.5', 150.5],
    ['$1,250.00', 1250],
    ['89,90', 89.9],
  ])('convierte %s en %d', (raw, expected) => {
    expect(parseAmount(raw)).toBe(expected);
  });

  it.each(['', 'abc', '1.234', '-5', '12.345'])('rechaza %j', (raw) => {
    expect(parseAmount(raw)).toBeNull();
  });
});
