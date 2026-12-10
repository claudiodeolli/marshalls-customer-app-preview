export interface SpecialtySummary {
  name: string;
  uuid?: string;
}

export interface SpecialtyOffer {
  name: string;
  uuid: string;
  price: number;
  referral: boolean;
}
