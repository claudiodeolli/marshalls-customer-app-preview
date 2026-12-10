export interface PhoneCountry {
  code: string;
  name: string;
  dial: string;
}

export interface PhoneInputProps {
  countryCode: string;
  onCountryChange: (countryCode: string) => void;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}
