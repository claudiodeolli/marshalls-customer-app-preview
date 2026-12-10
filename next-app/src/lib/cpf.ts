import {
  CPF_CHECK_DIGIT_MULTIPLIER,
  CPF_DIGIT_COUNT,
  CPF_FIRST_CHECK_DIGIT_INDEX,
  CPF_SECOND_CHECK_DIGIT_INDEX,
} from '@/constants/cpf.constants';

export function isValidCpf(cpf: string): boolean {
  const digits = cpf.replace(/\D/g, '');

  if (digits.length !== CPF_DIGIT_COUNT) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  let sum = 0;

  for (let digitIndex = 0; digitIndex < CPF_FIRST_CHECK_DIGIT_INDEX; digitIndex += 1) {
    sum += Number.parseInt(digits.charAt(digitIndex), 10) * (CPF_DIGIT_COUNT - 1 - digitIndex);
  }

  let remainder = (sum * CPF_CHECK_DIGIT_MULTIPLIER) % CPF_DIGIT_COUNT;

  if (remainder === CPF_CHECK_DIGIT_MULTIPLIER) remainder = 0;
  if (remainder !== Number.parseInt(digits.charAt(CPF_FIRST_CHECK_DIGIT_INDEX), 10)) return false;

  sum = 0;

  for (let digitIndex = 0; digitIndex < CPF_SECOND_CHECK_DIGIT_INDEX; digitIndex += 1) {
    sum += Number.parseInt(digits.charAt(digitIndex), 10) * (CPF_DIGIT_COUNT - digitIndex);
  }

  remainder = (sum * CPF_CHECK_DIGIT_MULTIPLIER) % CPF_DIGIT_COUNT;

  if (remainder === CPF_CHECK_DIGIT_MULTIPLIER) remainder = 0;

  return remainder === Number.parseInt(digits.charAt(CPF_SECOND_CHECK_DIGIT_INDEX), 10);
}
