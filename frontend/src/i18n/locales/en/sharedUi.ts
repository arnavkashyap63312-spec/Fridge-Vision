export const sharedUi = {
  apiUi: {
    demoReadOnly: 'This tour preview uses read-only demo data.',
    timeout: 'The request took too long. Please try again.',
    unreachable: 'Cannot reach API. Is the backend running?',
    aiLimit: 'You have reached the AI limit. Please try again later.',
    aiBusy: 'The AI is busy or slow right now. Please try again in a moment.',
    aiServiceProblem: 'The AI service had a problem. Please try again.',
    genericError: 'Something went wrong. Please try again.',
  },
  categoriesUi: {
    dairy: 'Dairy',
    produce: 'Produce',
    meat: 'Meat',
    bakery: 'Bakery',
    pantry: 'Pantry',
    beverage: 'Beverage',
    other: 'Other',
  },
  storageUi: {
    fridge: 'Fridge',
    freezer: 'Freezer',
    pantry: 'Pantry',
  },
  expirationUi: {
    buckets: {
      expired: {
        label: 'Expired',
        shortLabel: 'Expired',
        description: 'Past expiration date (urgent)',
      },
      soon: {
        label: '10 days or less',
        shortLabel: '≤ 10 days',
        description: 'Expires in 0–10 days (blush)',
      },
      mid: {
        label: '11–20 days',
        shortLabel: '11–20 days',
        description: 'Expires in 11–20 days (sage)',
      },
      fresh: {
        label: 'Over 20 days',
        shortLabel: '> 20 days',
        description: 'Expires in more than 20 days (green)',
      },
      none: {
        label: 'No date',
        shortLabel: 'No date',
        description: 'No expiration date recorded (grey)',
      },
    },
    badge: {
      noDate: 'No date',
      expiredAgo: 'Expired {{days}}d ago',
      expiresToday: 'Expires today',
      oneDayLeft: '1 day left',
      daysLeft: '{{days}} days left',
    },
    compact: {
      noDate: 'No date',
      expiredDays: 'Expired {{days}}d',
      today: 'Today',
      oneDayLeft: '1d left',
      daysLeft: '{{days}}d left',
    },
  },
  formatUi: {
    left: '{{quantity}} left',
  },
  tourDemoUi: {
    items: {
      organicEggs: 'Organic eggs',
      babySpinach: 'Baby spinach',
      cherryTomatoes: 'Cherry tomatoes',
      cheddarCheese: 'Cheddar cheese',
      oatMilk: 'Oat milk',
      sourdoughBread: 'Sourdough bread',
      avocados: 'Avocados',
      roastedChicken: 'Roasted chicken',
      blueberries: 'Blueberries',
    },
    riskLabels: {
      meatOrPoultry: 'meat or poultry',
      dairyOrEggs: 'dairy or eggs',
    },
    units: {
      carton: 'carton',
      bag: 'bag',
      items: 'items',
      block: 'block',
      loaf: 'loaf',
      pack: 'pack',
      punnet: 'punnet',
      eggs: 'eggs',
      grams: 'g',
    },
    ingredients: {
      eggs: 'Eggs',
      spinach: 'Spinach',
      sourdough: 'Sourdough',
      tomatoes: 'Tomatoes',
      cheddar: 'Cheddar',
      butter: 'Butter',
      dough: 'Dough',
    },
    recipes: {
      spinachEggToast: {
        title: 'Spinach & egg toast',
        step1: 'Toast the sourdough.',
        step2: 'Wilt spinach and cook the eggs.',
        step3: 'Pile everything on toast.',
      },
      tomatoCheddarMelt: {
        title: 'Tomato cheddar melt',
        step1: 'Slice tomatoes.',
        step2: 'Add cheddar to toast.',
        step3: 'Broil until golden.',
      },
      greenGardenOmelette: {
        title: 'Green garden omelette',
        step1: 'Whisk eggs.',
        step2: 'Fold through spinach and tomatoes.',
        step3: 'Cook gently until just set.',
      },
      cheddarTomatoToast: {
        title: 'Cheddar tomato toast',
        step1: 'Toast sourdough.',
        step2: 'Top with tomato and cheddar.',
        step3: 'Broil until melted.',
      },
    },
    mealTypes: {
      breakfast: 'Breakfast',
      lunch: 'Lunch',
    },
    recipeCategories: {
      quickMeals: 'Quick meals',
      comfortFood: 'Comfort food',
    },
    generated: {
      reply:
        '{{recipeCount}} recipes from your {{itemCount}} fridge items; {{readyCount}} uses only what you already have. Missing ingredients across these ideas: {{missing}}.',
      missingButter: 'butter',
      missingOliveOil: 'olive oil',
    },
    scan: {
      summary: '{{count}} items found. Review before adding them to your inventory.',
    },
    consume: {
      spokenTwoEggs: '2 eggs',
      spokenSomeCheese: 'some cheese',
      spokenHalfTheBread: 'half the bread',
      spokenBowlOfRice: 'a bowl of rice',
      eggsClarification: 'How much of the egg carton did you use? You have {{count}} {{unit}}.',
      cheeseClarification: 'How much cheddar cheese did you eat? You have {{count}} {{unit}}.',
    },
    estimateDish: {
      dishName: 'pizza',
      recipeTitle: 'Homemade pizza',
      reply:
        '“{{dish}}” for {{servings}} servings estimated from your saved recipe “{{recipe}}”: {{ingredientCount}} ingredients, {{matchedCount}} matched to your fridge. Not in your fridge: {{missing}}.',
      willUseEggs: 'Will use {{quantity}} eggs',
      notInFridge: 'Not in your fridge',
    },
  },
}
