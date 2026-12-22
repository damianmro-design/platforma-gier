import "server-only";
import { availableEvenings } from "@/lib/evenings";
import { DEFAULT_GAME_CARDS } from "@/lib/zagraj-catalog-defaults";
import { getPublishedCatalogSafe } from "@/lib/zagraj-public-catalog-server";

// Przy awarii katalogu korzystamy z danych zapasowych, tak jak strona główna.
export async function getEveningsWithCatalog() {
  const published = await getPublishedCatalogSafe();
  const catalog = published.length ? published : DEFAULT_GAME_CARDS;
  return { catalog, evenings: availableEvenings(catalog) };
}
