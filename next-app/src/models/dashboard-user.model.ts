export interface DashboardUserCompany {
  id: number;
  name: string;
  opened_at: string;
}

export interface DashboardUser {
  id: number;
  name: string;
  email: string;
  role: number;
  companies: DashboardUserCompany[];
}
