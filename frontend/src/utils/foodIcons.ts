import { CATEGORIES } from '../api/types'

export interface FoodIconEntry {
  key: string
  label: string
  keywords: string[]
  category: (typeof CATEGORIES)[number]
}

/**
 * Mirrors FOOD_ICON_KEYS in app/schemas/fridge.py (specific food icons).
 * Each key resolves to a local Microsoft Fluent Emoji (flat style) SVG at:
 *   /icons/food/<key>.svg
 *
 * Matching is intentionally conservative: if nothing matches cleanly,
 * resolveFoodIconKey() returns null and FoodIcon renders a neutral Lucide
 * category icon instead of a misleading food picture.
 */
export const FOOD_ICONS: FoodIconEntry[] = [
  // Produce
  { key: 'apple', label: 'Apple', keywords: ['apple', 'apples', 'honeycrisp', 'gala', 'fuji', 'granny smith'], category: 'Produce' },
  { key: 'banana', label: 'Banana', keywords: ['banana', 'bananas', 'plantain'], category: 'Produce' },
  { key: 'orange', label: 'Orange', keywords: ['orange', 'oranges', 'clementine', 'mandarin', 'tangerine', 'navel'], category: 'Produce' },
  { key: 'lemon', label: 'Lemon', keywords: ['lemon', 'lemons'], category: 'Produce' },
  { key: 'strawberry', label: 'Strawberry', keywords: ['strawberry', 'strawberries'], category: 'Produce' },
  { key: 'blueberry', label: 'Blueberry', keywords: ['blueberry', 'blueberries'], category: 'Produce' },
  { key: 'grapes', label: 'Grapes', keywords: ['grape', 'grapes'], category: 'Produce' },
  { key: 'avocado', label: 'Avocado', keywords: ['avocado', 'avocados'], category: 'Produce' },
  { key: 'broccoli', label: 'Broccoli', keywords: ['broccoli', 'broccolini'], category: 'Produce' },
  { key: 'carrot', label: 'Carrot', keywords: ['carrot', 'carrots'], category: 'Produce' },
  { key: 'potato', label: 'Potato', keywords: ['potato', 'potatoes', 'russet', 'yukon'], category: 'Produce' },
  { key: 'sweet_potato', label: 'Sweet Potato', keywords: ['sweet potato', 'sweet potatoes', 'yam', 'yams'], category: 'Produce' },
  { key: 'tomato', label: 'Tomato', keywords: ['tomato', 'tomatoes', 'roma'], category: 'Produce' },
  { key: 'onion', label: 'Onion', keywords: ['onion', 'onions', 'shallot', 'shallots'], category: 'Produce' },
  { key: 'garlic', label: 'Garlic', keywords: ['garlic'], category: 'Produce' },
  { key: 'lettuce', label: 'Lettuce & Greens', keywords: ['lettuce', 'romaine', 'iceberg', 'spinach', 'kale', 'arugula', 'greens', 'bok choy', 'cabbage', 'brussels sprout', 'brussels sprouts', 'brussel sprout', 'brussel sprouts'], category: 'Produce' },
  { key: 'corn', label: 'Corn', keywords: ['corn', 'sweetcorn'], category: 'Produce' },
  { key: 'cucumber', label: 'Cucumber', keywords: ['cucumber', 'cucumbers'], category: 'Produce' },
  { key: 'bell_pepper', label: 'Bell Pepper', keywords: ['bell pepper', 'bell peppers', 'sweet pepper'], category: 'Produce' },
  { key: 'pepper', label: 'Hot Pepper', keywords: ['jalapeno', 'serrano', 'habanero', 'chili pepper', 'hot pepper', 'cayenne'], category: 'Produce' },
  { key: 'mushroom', label: 'Mushroom', keywords: ['mushroom', 'mushrooms', 'shiitake', 'cremini', 'portobello'], category: 'Produce' },
  { key: 'eggplant', label: 'Eggplant', keywords: ['eggplant', 'aubergine'], category: 'Produce' },
  { key: 'pea_pod', label: 'Peas', keywords: ['pea', 'peas', 'snow pea', 'snow peas', 'snap pea', 'snap peas', 'edamame'], category: 'Produce' },
  { key: 'beans', label: 'Beans', keywords: ['bean', 'beans', 'lentil', 'lentils', 'chickpea', 'chickpeas'], category: 'Pantry' },

  // Dairy & Eggs
  { key: 'egg', label: 'Eggs', keywords: ['egg', 'eggs'], category: 'Dairy' },
  { key: 'milk', label: 'Milk', keywords: ['milk', 'oat milk', 'almond milk', 'soy milk', 'cream', 'half and half'], category: 'Dairy' },
  { key: 'cheese', label: 'Cheese', keywords: ['cheese', 'cheddar', 'mozzarella', 'parmesan', 'brie', 'feta', 'gouda', 'swiss', 'cottage'], category: 'Dairy' },
  { key: 'butter', label: 'Butter', keywords: ['butter', 'margarine', 'ghee'], category: 'Dairy' },
  { key: 'ice_cream', label: 'Ice Cream', keywords: ['ice cream', 'gelato', 'sorbet'], category: 'Dairy' },

  // Meat & Seafood
  { key: 'chicken', label: 'Chicken', keywords: ['chicken', 'turkey', 'poultry'], category: 'Meat' },
  { key: 'steak', label: 'Beef / Steak', keywords: ['steak', 'beef', 'ribeye', 'sirloin', 'brisket', 'pork', 'lamb', 'veal'], category: 'Meat' },
  { key: 'bacon', label: 'Bacon', keywords: ['bacon', 'pancetta'], category: 'Meat' },
  { key: 'fish', label: 'Fish', keywords: ['fish', 'salmon', 'tuna', 'cod', 'tilapia', 'trout', 'halibut', 'sardine'], category: 'Meat' },
  { key: 'shrimp', label: 'Shrimp', keywords: ['shrimp', 'prawn', 'prawns'], category: 'Meat' },
  { key: 'sausage', label: 'Sausage', keywords: ['sausage', 'hot dog', 'bratwurst', 'frankfurter'], category: 'Meat' },

  // Bakery & Grains
  { key: 'bread', label: 'Bread', keywords: ['bread', 'sourdough', 'baguette', 'toast', 'loaf', 'bun', 'buns', 'roll', 'rolls'], category: 'Bakery' },
  { key: 'bagel', label: 'Bagel', keywords: ['bagel', 'bagels'], category: 'Bakery' },
  { key: 'croissant', label: 'Croissant', keywords: ['croissant', 'pastry'], category: 'Bakery' },
  { key: 'rice', label: 'Rice', keywords: ['rice', 'jasmine', 'basmati', 'quinoa'], category: 'Pantry' },
  { key: 'pasta', label: 'Pasta', keywords: ['pasta', 'spaghetti', 'penne', 'noodle', 'noodles', 'macaroni', 'ramen', 'udon'], category: 'Pantry' },
  { key: 'pretzel', label: 'Pretzel', keywords: ['pretzel', 'pretzels'], category: 'Bakery' },
  { key: 'cookie', label: 'Cookie', keywords: ['cookie', 'cookies', 'biscuit'], category: 'Bakery' },
  { key: 'pancakes', label: 'Pancakes', keywords: ['pancake', 'pancakes', 'waffle', 'waffles'], category: 'Bakery' },

  // Pantry & Condiments
  { key: 'canned_food', label: 'Canned Food', keywords: ['canned', 'can of', 'tinned'], category: 'Pantry' },
  { key: 'jar', label: 'Jar / Sauce', keywords: ['sauce', 'jam', 'jelly', 'pickle', 'pickles', 'salsa', 'mayo', 'mustard', 'ketchup', 'tahini'], category: 'Pantry' },
  { key: 'salt', label: 'Salt / Spice', keywords: ['salt', 'peppercorn', 'spice', 'seasoning'], category: 'Pantry' },
  { key: 'honey', label: 'Honey', keywords: ['honey', 'maple syrup'], category: 'Pantry' },
  { key: 'peanut', label: 'Peanuts / Nuts', keywords: ['peanut', 'peanuts', 'almond', 'almonds', 'walnut', 'cashew', 'pecan', 'pistachio'], category: 'Pantry' },
  { key: 'olive', label: 'Olive', keywords: ['olive', 'olives'], category: 'Pantry' },
  { key: 'chocolate', label: 'Chocolate', keywords: ['chocolate', 'cocoa'], category: 'Pantry' },
  { key: 'candy', label: 'Candy', keywords: ['candy', 'gummies', 'sweetarts'], category: 'Pantry' },
  { key: 'popcorn', label: 'Popcorn', keywords: ['popcorn'], category: 'Pantry' },
  { key: 'sushi', label: 'Sushi', keywords: ['sushi', 'nori', 'wasabi'], category: 'Pantry' },
  { key: 'soup', label: 'Soup / Broth', keywords: ['soup', 'broth', 'stock', 'stew'], category: 'Pantry' },
  { key: 'dumpling', label: 'Dumpling', keywords: ['dumpling', 'gyoza', 'potsticker'], category: 'Other' },
  { key: 'tofu', label: 'Tofu / Crackers', keywords: ['tofu', 'tempeh', 'cracker', 'crackers'], category: 'Pantry' },

  // Beverages
  { key: 'juice', label: 'Juice', keywords: ['juice', 'smoothie', 'lemonade'], category: 'Beverage' },
  { key: 'coffee', label: 'Coffee', keywords: ['coffee', 'espresso', 'cold brew'], category: 'Beverage' },
  { key: 'tea', label: 'Tea', keywords: ['tea', 'matcha', 'chai'], category: 'Beverage' },
  { key: 'soda', label: 'Soda / Drink', keywords: ['soda', 'cola', 'kombucha', 'sparkling'], category: 'Beverage' },
  { key: 'water', label: 'Water', keywords: ['water', 'seltzer'], category: 'Beverage' },
  { key: 'wine', label: 'Wine', keywords: ['wine', 'prosecco', 'champagne'], category: 'Beverage' },
  { key: 'beer', label: 'Beer', keywords: ['beer', 'lager', 'ale', 'ipa', 'cider'], category: 'Beverage' },
]

export const FOOD_ICON_MAP = new Map<string, FoodIconEntry>(
  FOOD_ICONS.map((entry) => [entry.key, entry])
)

// Words that indicate a derived/processed product whose primary food noun
// should NOT cause a misleading match (e.g. "Avocado Oil" -> not avocado fruit,
// "Cheese Crackers" -> crackers, not cheese wedge).
const DERIVED_OIL_MODIFIERS = ['oil', 'vinegar', 'extract', 'powder', 'flavor', 'flavour', 'seasoning', 'seeds', 'seed']

/**
 * Resolves the best local Fluent Emoji icon key for a food item.
 * 1. Honors an explicit user/AI `icon_key` if valid.
 * 2. Matches keywords against the cleaned item name (handling brand names and
 *    adjectives like "Eggland's Best Organic Eggs" -> "egg").
 * 3. Checks multi-word keywords first for specificity (e.g. "sweet potato" before "potato",
 *    "grape tomato" -> "tomato" rather than "grapes").
 * 4. Returns null when nothing matches cleanly so a neutral category icon is shown.
 */
export function resolveFoodIconKey(itemName: string, explicitKey?: string | null): string | null {
  if (explicitKey && FOOD_ICON_MAP.has(explicitKey)) {
    return explicitKey
  }

  const normalized = itemName
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!normalized) return null

  const words = normalized.split(' ')
  const lastWord = words[words.length - 1]

  // Special guard for derived pantry items like "Avocado Oil" or "Sesame Oil"
  // so they fall back to a neutral Pantry icon rather than showing a fresh avocado.
  if (DERIVED_OIL_MODIFIERS.includes(lastWord)) {
    return null
  }

  // Prefer matching the noun near the end of the product name (handles brand prefixes
  // like "Eggland's Best Organic Eggs" or adjective modifiers like "Grape Tomatoes").
  // For multi-word keywords, check full phrase anywhere in the string.
  const allCandidates: { entry: FoodIconEntry; keyword: string; score: number }[] = []

  for (const entry of FOOD_ICONS) {
    for (const kw of entry.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const regex = new RegExp(`\\b${escaped}\\b`)
      const match = regex.exec(normalized)
      if (!match) continue

      const endPos = match.index + kw.length
      const isAtEnd = endPos === normalized.length
      const isMultiWord = kw.includes(' ')
      // Higher score: matches end noun > multi-word phrase > earlier keyword
      const score = (isAtEnd ? 100 : 0) + (isMultiWord ? 30 : 0) + match.index * 0.1 + kw.length * 0.01
      allCandidates.push({ entry, keyword: kw, score })
    }
  }

  if (allCandidates.length === 0) return null

  // Guard: "sushi chef product" or similar generic brand placeholders shouldn't show sushi
  const best = allCandidates.sort((a, b) => b.score - a.score)[0]
  if (best.entry.key === 'sushi' && /\bproduct\b/.test(normalized)) {
    return null
  }

  return best.entry.key
}

export function getFoodIconUrl(key: string): string {
  return `/icons/food/${key}.svg`
}
