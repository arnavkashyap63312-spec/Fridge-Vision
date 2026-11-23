from app.services.ai_recipe import AIRecipeService
from app.schemas.recipe import RecipeRequest

aiService = AIRecipeService()

fridge_items = ["Eggs (6 items)", "Milk (1 gallons)"]
requests = RecipeRequest()

requests.user_request = "something quick that has beef"
requests.meal_type = "breakfast"
requests.dietary_filters = ["non diary", "gluten free", "vegan"]

aiService.generate_recipes(fridge_items, requests)
