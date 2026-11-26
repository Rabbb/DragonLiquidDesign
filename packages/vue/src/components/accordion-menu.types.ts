export interface DlAccordionMenuLink {
  id: string
  label: string
  icon?: string
  href: string
  children?: never
}

export interface DlAccordionMenuGroup {
  id: string
  label: string
  icon?: string
  children: readonly DlAccordionMenuLink[]
  href?: never
}

export type DlAccordionMenuItem = DlAccordionMenuLink | DlAccordionMenuGroup
