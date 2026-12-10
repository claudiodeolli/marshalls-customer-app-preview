export interface ProfitDistributionDirectorTotal {
  director_id: number;
  name: string;
  total: number;
}

export interface ProfitDistributionDirectorAmount {
  director_id: number;
  amount: number;
}

export interface ProfitDistributionMonth {
  period: string;
  directors: ProfitDistributionDirectorAmount[];
}

export interface ProfitDistributionYear {
  total: number;
  directors: ProfitDistributionDirectorTotal[];
  months: ProfitDistributionMonth[];
}
