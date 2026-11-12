import {
  parsePhoneNumberFromString,
  getCountryCallingCode,
} from 'libphonenumber-js/max';

const ALLOWED_CHARS = /^[+\d\s().-]+$/;

export const validatePhone = (countryCode, phoneNumber) => {
  const input = (phoneNumber ?? '').trim();
  const cleanNumber = input.replace(/\D/g, '');

  if (!input || !ALLOWED_CHARS.test(input)) {
    return { isValid: false, cleanNumber };
  }

  try {
    const parsed = parsePhoneNumberFromString(input, countryCode);

    if (!parsed) return { isValid: false, cleanNumber };

    const isValid =
      parsed.isValid() &&
      parsed.countryCallingCode === getCountryCallingCode(countryCode) &&
      (!parsed.country || parsed.country === countryCode) &&
      ['MOBILE', 'FIXED_LINE_OR_MOBILE'].includes(parsed.getType());

    return {
      isValid,
      cleanNumber,
      e164: isValid ? parsed.number : undefined,
    };
  } catch {
    return { isValid: false, cleanNumber };
  }
};

export const validateEmail = email => {
  if (!email) return false;
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email.trim());
};
