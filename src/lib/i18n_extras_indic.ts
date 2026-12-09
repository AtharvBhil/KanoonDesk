import type { AppLanguage } from "./i18n";
import type { LocalizedExtras } from "./i18n_extras";
import { WEST_NORTH_EXTRAS } from "./i18n_extras_west_north";
import { SOUTH_EAST_EXTRAS } from "./i18n_extras_south_east";

export const INDIC_LOCALIZED_EXTRAS: Record<
  Exclude<AppLanguage, "en">,
  LocalizedExtras
> = {
  ...WEST_NORTH_EXTRAS,
  ...SOUTH_EAST_EXTRAS,
};
