from types import SimpleNamespace

from app.api.v1 import recipe as recipe_route
from app.schemas.recipe import RecipeRequest

rows = [SimpleNamespace(item_name="Eggs", quantity=6.0, unit="items"),
        SimpleNamespace(item_name="Milk", quantity=1.5, unit="gallons")]
fake_db = SimpleNamespace(query=lambda *a: SimpleNamespace(filter=lambda *a: SimpleNamespace(all=lambda: rows)))

got = {}
recipe_route.ai_service = SimpleNamespace(generate_recipes=lambda names, req: got.setdefault("names", names) and [])

recipe_route.generate_recipes(RecipeRequest(), fake_db)
print(got["names"])
assert got["names"] == ["Eggs (6 items)", "Milk (1.5 gallons)"], got["names"]  # :g drops the ".0"
print("RECIPE TODO 9 OK")