import { CATEGORIES } from '../api/types'
import { normalizeCategory } from './categories'

export interface FoodIconEntry {
  key: string
  label: string
  keywords: string[]
  category: (typeof CATEGORIES)[number]
}

/**
 * Mirrors FOOD_ICON_KEYS in app/schemas/fridge.py (specific food icons).
 * Each key resolves to a local flat SVG at:
 *   /icons/food/<key>.svg
 * Most are Microsoft Fluent Emoji (flat style) SVGs, with custom flat SVGs
 * for groceries Fluent Emoji does not cover (e.g. zucchini, oil bottle,
 * sauce bottle, yogurt, crackers, green grapes).
 *
 * Matching is intentionally conservative: if nothing matches cleanly,
 * resolveFoodIconKey() returns null and FoodIcon renders a colorful
 * category icon (never a grey outline placeholder).
 */
export const FOOD_ICONS: FoodIconEntry[] = [
  // Fruits & Produce
  { key: 'apple', label: 'Apple', keywords: ['apple', 'apples', 'honeycrisp', 'gala', 'fuji', 'pink lady', 'red delicious'], category: 'Produce' },
  { key: 'green_apple', label: 'Green Apple', keywords: ['green apple', 'green apples', 'granny smith'], category: 'Produce' },
  { key: 'banana', label: 'Banana', keywords: ['banana', 'bananas', 'plantain', 'plantains'], category: 'Produce' },
  { key: 'orange', label: 'Orange', keywords: ['orange', 'oranges', 'clementine', 'clementines', 'mandarin', 'mandarins', 'tangerine', 'tangerines', 'navel'], category: 'Produce' },
  { key: 'lemon', label: 'Lemon', keywords: ['lemon', 'lemons'], category: 'Produce' },
  { key: 'lime', label: 'Lime', keywords: ['lime', 'limes'], category: 'Produce' },
  { key: 'strawberry', label: 'Strawberry', keywords: ['strawberry', 'strawberries'], category: 'Produce' },
  { key: 'blueberry', label: 'Blueberry', keywords: ['blueberry', 'blueberries'], category: 'Produce' },
  { key: 'grapes', label: 'Grapes', keywords: ['grape', 'grapes'], category: 'Produce' },
  { key: 'green_grapes', label: 'Green Grapes', keywords: ['green grape', 'green grapes'], category: 'Produce' },
  { key: 'pear', label: 'Pear', keywords: ['pear', 'pears'], category: 'Produce' },
  { key: 'peach', label: 'Peach', keywords: ['peach', 'peaches', 'nectarine', 'nectarines'], category: 'Produce' },
  { key: 'watermelon', label: 'Watermelon', keywords: ['watermelon', 'watermelons'], category: 'Produce' },
  { key: 'pineapple', label: 'Pineapple', keywords: ['pineapple', 'pineapples'], category: 'Produce' },
  { key: 'mango', label: 'Mango', keywords: ['mango', 'mangoes', 'mangos'], category: 'Produce' },
  { key: 'kiwi', label: 'Kiwi', keywords: ['kiwi', 'kiwis', 'kiwi fruit', 'kiwifruit'], category: 'Produce' },
  { key: 'coconut', label: 'Coconut', keywords: ['coconut', 'coconuts'], category: 'Produce' },
  { key: 'melon', label: 'Melon', keywords: ['melon', 'melons', 'cantaloupe', 'cantaloupes', 'honeydew'], category: 'Produce' },
  { key: 'cherries', label: 'Cherries', keywords: ['cherry', 'cherries'], category: 'Produce' },
  { key: 'avocado', label: 'Avocado', keywords: ['avocado', 'avocados'], category: 'Produce' },
  { key: 'broccoli', label: 'Broccoli', keywords: ['broccoli', 'broccolini'], category: 'Produce' },
  { key: 'carrot', label: 'Carrot', keywords: ['carrot', 'carrots'], category: 'Produce' },
  { key: 'potato', label: 'Potato', keywords: ['potato', 'potatoes', 'russet', 'yukon'], category: 'Produce' },
  { key: 'sweet_potato', label: 'Sweet Potato', keywords: ['sweet potato', 'sweet potatoes', 'yam', 'yams'], category: 'Produce' },
  { key: 'tomato', label: 'Tomato', keywords: ['tomato', 'tomatoes', 'roma'], category: 'Produce' },
  { key: 'onion', label: 'Onion', keywords: ['onion', 'onions', 'shallot', 'shallots', 'red onion', 'red onions', 'yellow onion', 'yellow onions', 'white onion', 'white onions'], category: 'Produce' },
  { key: 'green_onion', label: 'Green Onion / Scallion', keywords: ['green onion', 'green onions', 'scallion', 'scallions', 'spring onion', 'spring onions', 'chive', 'chives'], category: 'Produce' },
  { key: 'garlic', label: 'Garlic', keywords: ['garlic'], category: 'Produce' },
  { key: 'ginger', label: 'Ginger', keywords: ['ginger', 'ginger root'], category: 'Produce' },
  { key: 'lettuce', label: 'Lettuce & Greens', keywords: ['lettuce', 'romaine', 'iceberg', 'spinach', 'kale', 'arugula', 'greens', 'mixed greens', 'spring mix', 'bok choy', 'watercress', 'swiss chard', 'collard greens', 'collards'], category: 'Produce' },
  { key: 'cabbage', label: 'Cabbage', keywords: ['cabbage', 'red cabbage', 'green cabbage', 'napa cabbage', 'savoy cabbage'], category: 'Produce' },
  { key: 'cauliflower', label: 'Cauliflower', keywords: ['cauliflower', 'cauliflowers'], category: 'Produce' },
  { key: 'celery', label: 'Celery', keywords: ['celery', 'celery stalk', 'celery sticks'], category: 'Produce' },
  { key: 'radish', label: 'Radish', keywords: ['radish', 'radishes', 'daikon', 'daikon radish'], category: 'Produce' },
  { key: 'beet', label: 'Beet', keywords: ['beet', 'beets', 'beetroot', 'beetroots'], category: 'Produce' },
  { key: 'leek', label: 'Leek', keywords: ['leek', 'leeks'], category: 'Produce' },
  { key: 'artichoke', label: 'Artichoke', keywords: ['artichoke', 'artichokes'], category: 'Produce' },
  { key: 'okra', label: 'Okra', keywords: ['okra', 'lady finger', 'lady fingers'], category: 'Produce' },
  { key: 'brussels_sprouts', label: 'Brussels Sprouts', keywords: ['brussels sprout', 'brussels sprouts', 'brussel sprout', 'brussel sprouts', 'brussels', 'brussel'], category: 'Produce' },
  { key: 'asparagus', label: 'Asparagus', keywords: ['asparagus'], category: 'Produce' },
  { key: 'corn', label: 'Corn', keywords: ['corn', 'sweetcorn', 'corn on the cob'], category: 'Produce' },
  { key: 'cucumber', label: 'Cucumber', keywords: ['cucumber', 'cucumbers'], category: 'Produce' },
  { key: 'zucchini', label: 'Zucchini', keywords: ['zucchini', 'zucchinis', 'courgette', 'courgettes'], category: 'Produce' },
  { key: 'bell_pepper', label: 'Bell Pepper', keywords: ['bell pepper', 'bell peppers', 'sweet pepper', 'sweet peppers', 'red pepper', 'red peppers', 'yellow pepper', 'yellow peppers', 'green pepper', 'green peppers'], category: 'Produce' },
  { key: 'pepper', label: 'Hot Pepper', keywords: ['jalapeno', 'jalapenos', 'serrano', 'habanero', 'chili pepper', 'chili peppers', 'hot pepper', 'hot peppers', 'cayenne', 'chili', 'chillies', 'chile'], category: 'Produce' },
  { key: 'mushroom', label: 'Mushroom', keywords: ['mushroom', 'mushrooms', 'shiitake', 'cremini', 'portobello', 'button mushroom', 'oyster mushroom'], category: 'Produce' },
  { key: 'eggplant', label: 'Eggplant', keywords: ['eggplant', 'eggplants', 'aubergine', 'aubergines'], category: 'Produce' },
  { key: 'pumpkin', label: 'Pumpkin / Squash', keywords: ['pumpkin', 'pumpkins', 'squash', 'butternut squash', 'acorn squash'], category: 'Produce' },
  { key: 'pea_pod', label: 'Peas', keywords: ['pea', 'peas', 'snow pea', 'snow peas', 'snap pea', 'snap peas', 'edamame'], category: 'Produce' },
  { key: 'herbs', label: 'Fresh Herbs', keywords: ['herb', 'herbs', 'basil', 'cilantro', 'parsley', 'mint', 'dill', 'sage', 'tarragon', 'fresh thyme', 'fresh rosemary'], category: 'Produce' },
  { key: 'beans', label: 'Beans', keywords: ['bean', 'beans', 'lentil', 'lentils', 'chickpea', 'chickpeas', 'black beans', 'kidney beans', 'pinto beans', 'cannellini'], category: 'Pantry' },

  // Dairy & Eggs
  { key: 'egg', label: 'Eggs', keywords: ['egg', 'eggs', 'egg whites', 'egg yolks'], category: 'Dairy' },
  { key: 'milk', label: 'Milk', keywords: ['milk', 'oat milk', 'almond milk', 'soy milk', 'coconut milk', 'rice milk', 'cashew milk', 'cream', 'half and half', 'heavy cream', 'whipping cream'], category: 'Dairy' },
  { key: 'cheese', label: 'Cheese', keywords: ['cheese', 'cheeses', 'cheddar', 'mozzarella', 'parmesan', 'parmigiano', 'brie', 'feta', 'gouda', 'swiss', 'cottage cheese', 'cream cheese', 'blue cheese', 'goat cheese', 'pepper jack', 'provolone', 'ricotta'], category: 'Dairy' },
  { key: 'yogurt', label: 'Yogurt', keywords: ['yogurt', 'yogurts', 'yoghurt', 'yoghurts', 'greek yogurt', 'greek yoghurt', 'skyr', 'kefir'], category: 'Dairy' },
  { key: 'butter', label: 'Butter', keywords: ['butter', 'margarine', 'ghee'], category: 'Dairy' },
  { key: 'ice_cream', label: 'Ice Cream', keywords: ['ice cream', 'gelato', 'sorbet', 'frozen yogurt'], category: 'Dairy' },
  { key: 'sour_cream', label: 'Sour Cream', keywords: ['sour cream', 'sour creams', 'crème fraîche', 'creme fraiche'], category: 'Dairy' },

  // Meat & Seafood
  { key: 'chicken', label: 'Chicken', keywords: ['chicken', 'turkey', 'poultry', 'chicken breast', 'chicken thighs', 'chicken wings', 'rotisserie chicken', 'ground chicken', 'ground turkey'], category: 'Meat' },
  { key: 'steak', label: 'Beef / Steak', keywords: ['steak', 'steaks', 'beef', 'ribeye', 'sirloin', 'brisket', 'pork', 'pork chop', 'pork chops', 'lamb', 'lamb chops', 'veal', 'ham', 'prosciutto', 'ground beef', 'roast beef', 'tenderloin', 'filet mignon'], category: 'Meat' },
  { key: 'bacon', label: 'Bacon', keywords: ['bacon', 'pancetta'], category: 'Meat' },
  { key: 'sausage', label: 'Sausage', keywords: ['sausage', 'sausages', 'hot dog', 'hot dogs', 'bratwurst', 'frankfurter', 'frankfurters', 'salami', 'pepperoni', 'chorizo', 'kielbasa'], category: 'Meat' },
  { key: 'fish', label: 'Fish', keywords: ['fish', 'salmon', 'tuna', 'cod', 'tilapia', 'trout', 'halibut', 'sardine', 'sardines', 'anchovy', 'anchovies', 'mackerel', 'haddock', 'catfish', 'sea bass', 'snapper', 'pollock', 'fish fillet', 'fish fillets', 'seafood'], category: 'Meat' },
  { key: 'shrimp', label: 'Shrimp', keywords: ['shrimp', 'shrimps', 'prawn', 'prawns', 'shellfish'], category: 'Meat' },
  { key: 'crab', label: 'Crab', keywords: ['crab', 'crabs', 'crab meat', 'crab legs', 'king crab'], category: 'Meat' },
  { key: 'lobster', label: 'Lobster', keywords: ['lobster', 'lobsters', 'lobster tail', 'lobster tails', 'crayfish', 'crawfish'], category: 'Meat' },
  { key: 'squid', label: 'Squid / Calamari', keywords: ['squid', 'squids', 'calamari'], category: 'Meat' },
  { key: 'octopus', label: 'Octopus', keywords: ['octopus', 'octopuses'], category: 'Meat' },
  { key: 'oyster', label: 'Oyster / Shellfish', keywords: ['oyster', 'oysters', 'clam', 'clams', 'mussel', 'mussels', 'scallop', 'scallops'], category: 'Meat' },
  { key: 'deli_meat', label: 'Deli Meat', keywords: ['deli meat', 'deli meats', 'lunch meat', 'lunch meats', 'cold cuts', 'turkey slices', 'turkey breast', 'ham slices', 'roast beef slices', 'pastrami', 'mortadella'], category: 'Meat' },

  // Bakery & Grains
  { key: 'bread', label: 'Bread', keywords: ['bread', 'sourdough', 'toast', 'loaf', 'loaves', 'bun', 'buns', 'roll', 'rolls', 'white bread', 'wheat bread', 'whole wheat bread', 'multigrain bread', 'rye bread'], category: 'Bakery' },
  { key: 'baguette', label: 'Baguette', keywords: ['baguette', 'baguettes', 'french bread', 'baguette bread'], category: 'Bakery' },
  { key: 'bagel', label: 'Bagel', keywords: ['bagel', 'bagels'], category: 'Bakery' },
  { key: 'croissant', label: 'Croissant', keywords: ['croissant', 'croissants', 'pastry', 'pastries'], category: 'Bakery' },
  { key: 'flatbread', label: 'Flatbread / Tortilla', keywords: ['flatbread', 'flatbreads', 'tortilla', 'tortillas', 'pita', 'pitas', 'pita bread', 'naan', 'lavash', 'wrap', 'wraps', 'roti'], category: 'Bakery' },
  { key: 'waffle', label: 'Waffle', keywords: ['waffle', 'waffles'], category: 'Bakery' },
  { key: 'pancakes', label: 'Pancakes', keywords: ['pancake', 'pancakes', 'flapjack', 'crepe', 'crepes'], category: 'Bakery' },
  { key: 'rice', label: 'Rice', keywords: ['rice', 'jasmine', 'basmati', 'arborio', 'brown rice', 'white rice', 'wild rice', 'jasmine rice', 'basmati rice'], category: 'Pantry' },
  { key: 'grains', label: 'Grains / Oats', keywords: ['grain', 'grains', 'oat', 'oats', 'oatmeal', 'rolled oats', 'cereal', 'cereals', 'flour', 'quinoa', 'barley', 'couscous', 'bulgur', 'millet', 'wheat', 'wheat berries', 'cornmeal', 'polenta', 'granola'], category: 'Pantry' },
  { key: 'pasta', label: 'Pasta', keywords: ['pasta', 'spaghetti', 'penne', 'macaroni', 'noodle', 'noodles', 'ramen', 'udon', 'linguine', 'fettuccine', 'fusilli', 'rigatoni', 'lasagna', 'ravioli', 'tortellini', 'gnocchi'], category: 'Pantry' },
  { key: 'pretzel', label: 'Pretzel', keywords: ['pretzel', 'pretzels'], category: 'Bakery' },
  { key: 'cookie', label: 'Cookie', keywords: ['cookie', 'cookies', 'biscuit', 'biscuits', 'shortbread', 'macaron', 'macarons'], category: 'Bakery' },
  { key: 'doughnut', label: 'Doughnut', keywords: ['doughnut', 'doughnuts', 'donut', 'donuts'], category: 'Bakery' },
  { key: 'muffin', label: 'Muffin / Cupcake', keywords: ['muffin', 'muffins', 'cupcake', 'cupcakes'], category: 'Bakery' },
  { key: 'cake', label: 'Cake', keywords: ['cake', 'cakes', 'birthday cake', 'cheesecake', 'layer cake'], category: 'Bakery' },
  { key: 'pie', label: 'Pie / Tart', keywords: ['pie', 'pies', 'tart', 'tarts', 'fruit pie', 'pumpkin pie'], category: 'Bakery' },

  // Pantry, Condiments & Snacks
  { key: 'canned_food', label: 'Canned Food', keywords: ['canned', 'can of', 'cans of', 'tinned', 'tin of', 'canned food', 'canned goods'], category: 'Pantry' },
  { key: 'jar', label: 'Jar / Jam', keywords: ['jam', 'jams', 'jelly', 'jellies', 'preserve', 'preserves', 'marmalade', 'pickle', 'pickles', 'pickled', 'relish', 'chutney', 'salsa', 'tahini', 'tapenade', 'applesauce'], category: 'Pantry' },
  { key: 'sauce_bottle', label: 'Sauce Bottle', keywords: ['sauce', 'sauces', 'soy sauce', 'sriracha', 'hoisin', 'hoisin sauce', 'oyster sauce', 'fish sauce', 'hot sauce', 'chili sauce', 'chili crisp', 'ketchup', 'mustard', 'mayonnaise', 'mayo', 'aioli', 'bbq sauce', 'barbecue sauce', 'steak sauce', 'worcestershire', 'teriyaki', 'teriyaki sauce', 'ponzu', 'vinegar', 'vinegars', 'balsamic', 'apple cider vinegar', 'white vinegar', 'rice vinegar', 'dressing', 'salad dressing', 'ranch', 'vinaigrette', 'gravy'], category: 'Pantry' },
  { key: 'oil_bottle', label: 'Oil Bottle', keywords: ['oil', 'oils', 'olive oil', 'avocado oil', 'sesame oil', 'coconut oil', 'vegetable oil', 'canola oil', 'sunflower oil', 'corn oil', 'peanut oil', 'grapeseed oil', 'grapeseed', 'plant oil', 'cooking oil', 'truffle oil', 'chili oil'], category: 'Pantry' },
  { key: 'salt', label: 'Salt', keywords: ['salt', 'sea salt', 'kosher salt', 'table salt', 'rock salt', 'himalayan salt', 'pink salt', 'salt flakes'], category: 'Pantry' },
  { key: 'spice_jar', label: 'Spices / Seasoning', keywords: ['spice', 'spices', 'seasoning', 'seasonings', 'peppercorn', 'peppercorns', 'black pepper', 'ground pepper', 'ground peppercorn', 'white pepper', 'cumin', 'paprika', 'cinnamon', 'turmeric', 'curry powder', 'oregano', 'rosemary', 'thyme', 'bay leaf', 'bay leaves', 'nutmeg', 'cloves', 'cardamom', 'coriander', 'chili powder', 'garlic powder', 'onion powder', 'cajun', 'italian seasoning', 'taco seasoning', 'everything bagel', 'zaatar', 'sumac', 'saffron', 'vanilla extract', 'almond extract', 'extract', 'baking powder', 'baking soda', 'yeast', 'red pepper flakes', 'crushed red pepper', 'chili flakes'], category: 'Pantry' },
  { key: 'seeds', label: 'Seeds', keywords: ['seed', 'seeds', 'sesame seeds', 'sesame seed', 'chia seeds', 'chia seed', 'flax seeds', 'flaxseed', 'flax', 'sunflower seeds', 'pumpkin seeds', 'pepitas', 'hemp seeds', 'poppy seeds'], category: 'Pantry' },
  { key: 'honey', label: 'Honey / Syrup', keywords: ['honey', 'maple syrup', 'maple', 'agave', 'agave nectar', 'simple syrup'], category: 'Pantry' },
  { key: 'peanut', label: 'Peanuts / Nuts', keywords: ['peanut', 'peanuts', 'peanut butter', 'almond', 'almonds', 'almond butter', 'walnut', 'walnuts', 'cashew', 'cashews', 'pecan', 'pecans', 'pistachio', 'pistachios', 'hazelnut', 'hazelnuts', 'macadamia', 'brazil nut', 'brazil nuts', 'pine nut', 'pine nuts', 'mixed nuts', 'nut', 'nuts', 'chestnut', 'chestnuts'], category: 'Pantry' },
  { key: 'olive', label: 'Olive', keywords: ['olive', 'olives', 'kalamata', 'green olives', 'black olives'], category: 'Pantry' },
  { key: 'chocolate', label: 'Chocolate', keywords: ['chocolate', 'chocolates', 'cocoa', 'chocolate bar', 'chocolate bars', 'chocolate chips'], category: 'Pantry' },
  { key: 'candy', label: 'Candy', keywords: ['candy', 'candies', 'gummies', 'gummy', 'sweetarts', 'sweet tarts', 'lollipop', 'lollipops', 'marshmallow', 'marshmallows', 'gum'], category: 'Pantry' },
  { key: 'crackers', label: 'Crackers', keywords: ['cracker', 'crackers', 'saltine', 'saltines', 'cheese crackers', 'graham cracker', 'graham crackers', 'ritz', 'triscuit'], category: 'Pantry' },
  { key: 'granola_bar', label: 'Snack Bar', keywords: ['granola bar', 'granola bars', 'energy bar', 'energy bars', 'protein bar', 'protein bars', 'snack bar', 'snack bars'], category: 'Pantry' },
  { key: 'leftovers', label: 'Leftovers / Prepared Meal', keywords: ['leftover', 'leftovers', 'leftover meal', 'leftover food', 'meal prep', 'prepared meal', 'prepared meals', 'ready meal', 'ready meals'], category: 'Other' },
  { key: 'chips', label: 'Chips', keywords: ['chip', 'chips', 'potato chip', 'potato chips', 'tortilla chips', 'corn chips', 'crisps', 'nacho', 'nachos', 'pringles', 'doritos', 'cheetos'], category: 'Pantry' },
  { key: 'popcorn', label: 'Popcorn', keywords: ['popcorn', 'popcorn kernels'], category: 'Pantry' },
  { key: 'sushi', label: 'Sushi', keywords: ['sushi', 'sushi roll', 'sushi rolls', 'nori', 'wasabi', 'sashimi', 'maki', 'nigiri'], category: 'Pantry' },
  { key: 'soup', label: 'Soup / Broth', keywords: ['soup', 'soups', 'broth', 'broths', 'stock', 'stocks', 'stew', 'stews', 'bouillon'], category: 'Pantry' },
  { key: 'dumpling', label: 'Dumpling', keywords: ['dumpling', 'dumplings', 'gyoza', 'potsticker', 'potstickers', 'wonton', 'wontons'], category: 'Other' },
  { key: 'tofu', label: 'Tofu', keywords: ['tofu', 'tempeh', 'silken tofu', 'firm tofu', 'extra firm tofu'], category: 'Pantry' },
  { key: 'frozen_food', label: 'Frozen Food', keywords: ['frozen', 'frozen food', 'frozen foods', 'frozen meal', 'frozen meals', 'frozen dinner', 'frozen dinners', 'frozen entree', 'frozen vegetables', 'frozen veggies', 'frozen fruit', 'popsicle', 'popsicles', 'ice pop', 'ice pops'], category: 'Other' },
  { key: 'pizza', label: 'Pizza', keywords: ['pizza', 'pizzas'], category: 'Other' },
  { key: 'fries', label: 'Fries', keywords: ['fries', 'french fries', 'frozen fries'], category: 'Other' },

  // Beverages
  { key: 'juice', label: 'Juice', keywords: ['juice', 'juices', 'smoothie', 'smoothies', 'lemonade', 'limeade', 'apple juice', 'orange juice', 'fruit punch', 'cranberry juice', 'grape juice'], category: 'Beverage' },
  { key: 'coffee', label: 'Coffee', keywords: ['coffee', 'espresso', 'cold brew', 'iced coffee', 'coffee beans', 'ground coffee', 'latte', 'cappuccino'], category: 'Beverage' },
  { key: 'tea', label: 'Tea', keywords: ['tea', 'teas', 'matcha', 'chai', 'green tea', 'black tea', 'herbal tea', 'iced tea', 'earl grey', 'oolong'], category: 'Beverage' },
  { key: 'soda', label: 'Soda / Drink', keywords: ['soda', 'sodas', 'cola', 'kombucha', 'sparkling', 'energy drink', 'sports drink', 'gatorade', 'soft drink'], category: 'Beverage' },
  { key: 'water', label: 'Water', keywords: ['water', 'waters', 'seltzer', 'sparkling water', 'mineral water', 'spring water', 'distilled water'], category: 'Beverage' },
  { key: 'wine', label: 'Wine', keywords: ['wine', 'prosecco', 'champagne', 'red wine', 'white wine'], category: 'Beverage' },
  { key: 'beer', label: 'Beer', keywords: ['beer', 'lager', 'ale', 'ipa', 'cider', 'hard cider', 'stout', 'pilsner'], category: 'Beverage' },
  { key: 'bubble_tea', label: 'Bubble Tea', keywords: ['bubble tea', 'boba', 'boba tea', 'milk tea', 'thai tea'], category: 'Beverage' },
  { key: 'beverage_box', label: 'Juice Box / Carton', keywords: ['juice box', 'juice boxes', 'beverage box', 'carton', 'cartons', 'drink box'], category: 'Beverage' },
]

export const FOOD_ICON_MAP = new Map<string, FoodIconEntry>(
  FOOD_ICONS.map((entry) => [entry.key, entry])
)

// Neutral category fallback assets (all colorful flat SVGs).
export const CATEGORY_ICON_KEYS = {
  Dairy: 'category_dairy',
  Produce: 'category_produce',
  Meat: 'category_meat',
  Bakery: 'category_bakery',
  Pantry: 'category_pantry',
  Beverage: 'category_beverage',
  Other: 'category_other',
} as const

export const CATEGORY_ICON_KEY_SET = new Set<string>(Object.values(CATEGORY_ICON_KEYS))

export function getCategoryIconKey(category?: string | null): string {
  return CATEGORY_ICON_KEYS[normalizeCategory(category)]
}

export function getCategoryIconUrl(category?: string | null): string {
  return getFoodIconUrl(getCategoryIconKey(category))
}

function keywordForms(keyword: string): string[] {
  const words = keyword.split(' ')
  const last = words.at(-1) ?? keyword
  const stem = words.slice(0, -1)
  const forms = new Set([keyword])

  if (/[^aeiou]y$/.test(last)) forms.add([...stem, `${last.slice(0, -1)}ies`].join(' '))
  else if (/(s|x|z|ch|sh)$/.test(last)) forms.add([...stem, `${last}es`].join(' '))
  else if (!last.endsWith('s')) forms.add([...stem, `${last}s`].join(' '))

  return [...forms]
}

/**
 * Resolves the best local flat icon key for a food item.
 * 1. Honors an explicit user/AI `icon_key` if it is a known food or category key.
 * 2. Matches keywords against the cleaned item name (handling brand names and
 *    adjectives like "Eggland's Best Organic Eggs" -> "egg").
 * 3. Checks multi-word keywords first for specificity (e.g. "sweet potato"
 *    before "potato", "green grapes" before "grapes", "sesame oil" -> oil bottle).
 * 4. Returns null when nothing matches cleanly so a colorful category icon is shown.
 */
export function resolveFoodIconKey(itemName: string, explicitKey?: string | null): string | null {
  const cleanedExplicit = explicitKey?.trim().toLowerCase() ?? ''
  if (
    cleanedExplicit &&
    (FOOD_ICON_MAP.has(cleanedExplicit) || CATEGORY_ICON_KEY_SET.has(cleanedExplicit))
  ) {
    return cleanedExplicit
  }

  const normalized = itemName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]s\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!normalized) return null

  // Prefer matching the noun near the end of the product name (handles brand prefixes
  // like "Eggland's Best Organic Eggs" or adjective modifiers like "Grape Tomatoes").
  // For multi-word keywords, check full phrase anywhere in the string.
  const allCandidates: { entry: FoodIconEntry; keyword: string; score: number }[] = []

  for (const entry of FOOD_ICONS) {
    for (const keyword of entry.keywords) {
      for (const phrase of keywordForms(keyword)) {
        const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const regex = new RegExp(`\\b${escaped}\\b`)
        const match = regex.exec(normalized)
        if (!match) continue

        const isAtEnd = match.index + phrase.length === normalized.length
        const wordCount = phrase.split(' ').length
        const score = (isAtEnd ? 100 : 0) + wordCount * 20 + phrase.length * 0.1 + match.index * 0.01
        allCandidates.push({ entry, keyword: phrase, score })
      }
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
