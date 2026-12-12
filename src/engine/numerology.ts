export const EXPRESSION_SOURCE =
  'https://www.numerology.com/articles/your-numerology-chart/expression-number/';
export const EXPRESSION_RULES_VERSION = 'numerology-expression-2026.12.03';
export const NAME_NUMBER_TABLE = [
  { value: 1, letters: 'A J S' },
  { value: 2, letters: 'B K T' },
  { value: 3, letters: 'C L U' },
  { value: 4, letters: 'D M V' },
  { value: 5, letters: 'E N W' },
  { value: 6, letters: 'F O X' },
  { value: 7, letters: 'G P Y' },
  { value: 8, letters: 'H Q Z' },
  { value: 9, letters: 'I R' },
] as const;

/** Numerology.com's full-name total convention, not separate-name reduction. */
export function expressionNumber(name: string, keepMasters = true) {
  if (name.length > 160) throw new Error('姓名输入最多160个字符，请勿截短姓名后计算。');
  // Validate before uppercasing: e.g. ß must not silently become SS.
  const unsupported = Array.from(name).find((character) => !/^[A-Za-z '\-‘’]$/.test(character));
  if (unsupported !== undefined)
    throw new Error(
      `不支持字符 ${JSON.stringify(unsupported)}。仅接受A–Z英文字母、半角空格、连字符 - 与撇号 ' ‘ ’；不自动转写汉字、重音字母或数字。`,
    );
  if (!/[A-Za-z]/.test(name)) throw new Error('请输入至少一个A–Z英文字母。');

  const letters: { index: number; letter: string; value: number }[] = [];
  const ignoredSeparators: { index: number; character: string }[] = [];
  Array.from(name).forEach((character, index) => {
    if (/[A-Za-z]/.test(character)) {
      const letter = character.toUpperCase();
      letters.push({ index, letter, value: ((letter.charCodeAt(0) - 65) % 9) + 1 });
    } else ignoredSeparators.push({ index, character });
  });
  const total = letters.reduce((sum, letter) => sum + letter.value, 0);
  let value = total;
  const steps = [`${letters.map((letter) => letter.value).join(' + ')} = ${total}`];
  while (value > 9 && !(keepMasters && [11, 22, 33].includes(value))) {
    const digits = String(value).split('').map(Number);
    const reduced = digits.reduce((sum, digit) => sum + digit, 0);
    steps.push(`${digits.join(' + ')} = ${reduced}`);
    value = reduced;
  }
  return {
    kind: 'expression' as const,
    inputName: name,
    normalizedName: name.trim().toUpperCase(),
    letters,
    ignoredSeparators,
    total,
    value,
    keepMasters,
    steps,
    algorithm: 'pythagorean-full-name-total',
    rulesVersion: EXPRESSION_RULES_VERSION,
    rule: 'A–Z按1至9循环赋值；出生全名的所有字母先合计，再对总和逐位归数。各姓名部分不单独归数。',
    inputPolicy:
      '只接受A–Z/a–z；半角空格、连字符-、直撇号及左右弯撇号不计值，位置保留。其他字符报错，不转写或删去。最多160字符。',
    source: EXPRESSION_SOURCE,
  };
}
