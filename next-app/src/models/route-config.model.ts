export interface BreadcrumbItem {
  text: string;
  href?: string;
  active?: boolean;
}

export interface RouteConfigEntry {
  pageTitle: string;
  breadcrumb: BreadcrumbItem[];
  breadcrumbIcon?: string;
  breadcrumbImage?: string;
  pageTitleImage?: string;
}

export type RouteSearchParams = string | { toString: () => string } | null;
