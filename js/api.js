// Fetch products from a free demo API (DummyJSON)
const CATEGORIES = ["kitchen-accessories", "home-decoration", "furniture"];

export async function fetchProducts() {
  const responses = await Promise.all(
    CATEGORIES.map((category) => fetch(`https://dummyjson.com/products/category/${category}`))
  );
  if (responses.some((response) => !response.ok)) throw new Error("Server error");
  const results = await Promise.all(responses.map((response) => response.json()));

  return results
    .flatMap((result) => result.products)
    .map(({ id, title, price, category, description, thumbnail }) => ({
      id,
      name: title,
      price,
      category: category.replace(/-/g, " "),
      description,
      image: thumbnail
    }));
}
