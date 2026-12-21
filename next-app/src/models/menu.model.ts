export interface MenuIconDefinition {
  viewBox: string;
  fill: string;
  stroke: string;
  strokeWidth: string;
  inner: string;
}

export interface MenuSectionHeader {
  header: string;
}

export interface MenuNavigationItem {
  title: string;
  href: string;
  icon: MenuIconDefinition;
  sideMenuIcon?: MenuIconDefinition;
}

export type MenuItem = MenuSectionHeader | MenuNavigationItem;
