// TEST FIXTURE ONLY. Mirrors the shape/IDs described for the Zeus sample catalogue so tests can run
// without the frontend repo. Values (prices, stock, ratings...) are placeholders, NOT the real catalogue.
export const fixtureCollections = [
  { id: "legacy", name: "Legacy", segment: "Heritage", tagline: "Built on history", image: "/images/collection-legacy.webp" },
  { id: "velocity", name: "Velocity", segment: "Performance", tagline: "Made to move", image: "/images/collection-velocity.webp" },
  { id: "urban", name: "Urban", segment: "Streetwear", tagline: "City ready", image: "/images/collection-urban.webp" },
];

export const fixtureProducts = [
  { id: "legacy-jersey", name: "Legacy Jersey", category: "Jerseys", collection: "legacy", color: "Black", price: 2999, image: "/images/jersey.webp", images: ["/images/jersey.webp", "/images/jersey-2.webp"], variants: [{ size: "S", stock: 5 }, { size: "M", stock: 8 }, { size: "L", stock: 0 }, { size: "XL", stock: 3 }], rating: 4.8, reviews: 120, description: "Fixture jersey", material: "Polyester" },
  { id: "velocity-pro", name: "Velocity Pro Sneaker", category: "Footwear", collection: "velocity", color: "White", price: 7999, image: "/images/sneaker.webp", images: ["/images/sneaker.webp"], variants: [{ size: "8", stock: 4 }, { size: "9", stock: 6 }, { size: "10", stock: 2 }], rating: 4.6, reviews: 80, description: "Fixture sneaker", material: "Mesh" },
  { id: "urban-jacket", name: "Urban Jacket", category: "Jackets", collection: "urban", color: "Olive", price: 5999, image: "/images/jacket.webp", images: ["/images/jacket.webp"], variants: [{ size: "M", stock: 7 }, { size: "L", stock: 1 }], rating: 4.5, reviews: 60, description: "Fixture jacket", material: "Cotton blend" },
  { id: "frame-01", name: "Frame 01 Sunglasses", category: "Accessories", collection: "urban", color: "Black", price: 1999, image: "/images/frame.webp", images: ["/images/frame.webp"], variants: [{ size: "One Size", stock: 10 }], rating: 4.2, reviews: 30, description: "Fixture sunglasses", material: "Acetate" },
  { id: "classic-cap", name: "Classic Cap", category: "Accessories", collection: "legacy", color: "Navy", price: 999, image: "/images/cap.webp", images: ["/images/cap.webp"], variants: [{ size: "One Size", stock: 20 }], rating: 4.0, reviews: 15, description: "Fixture cap", material: "Cotton" },
  { id: "noir-01", name: "Noir 01 Eau de Parfum", category: "Fragrance", collection: "noir", color: "Black", price: 3499, image: "/images/noir.webp", images: ["/images/noir.webp"], variants: [{ size: "50ml", stock: 12 }, { size: "100ml", stock: 6 }], rating: 4.9, reviews: 45, description: "Fixture perfume", material: "Glass" },
];
