/** The drinks on the menu of a chain or a cafe. */
export interface MenuDto {
  id: string;
  name: string;
  isChain: boolean;
  /** How many cafes the menu is for. */
  outlets: number;
  /** Drink ids. */
  drinks: string[];
  source: string | null;
  /** Null when the menu is not known. */
  checkedAt: string | null;
}

export type SaveMenuDto = Pick<MenuDto, 'drinks' | 'source'>;
