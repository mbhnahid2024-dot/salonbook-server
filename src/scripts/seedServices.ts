import { client, col, connectDB } from "../config/db.js";

const img = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`;
const make = (
  serviceName: string,
  category: string,
  price: number,
  duration: number,
  image: string,
  description: string,
) => ({
  serviceName,
  category,
  price,
  duration,
  image: img(image),
  description,
  status: "active",
  createdAt: new Date(),
});

async function run() {
  await connectDB();
  if (await col("services").countDocuments()) {
    console.log("Services already exist. Skipping.");
    return;
  }
  await col("services").insertMany([
    make(
      "Classic Haircut & Blow-dry",
      "Haircut & Styling",
      25,
      45,
      "photo-1560066984-138dadb4c035",
      "A precise cut tailored to your face shape, finished with a smooth professional blow-dry.",
    ),
    make(
      "Full Hair Coloring",
      "Hair Coloring",
      80,
      120,
      "photo-1522337360788-8b13dee7a37e",
      "Rich, long-lasting colour using ammonia-free products, from natural tones to bold shades.",
    ),
    make(
      "Keratin Hair Treatment",
      "Hair Treatment",
      95,
      150,
      "photo-1522337360788-8b13dee7a37e",
      "Smoothing keratin treatment that tames frizz and leaves hair silky for weeks.",
    ),
    make(
      "Hydrating Facial",
      "Facial & Skincare",
      55,
      60,
      "photo-1570172619644-dfd03ed5d881",
      "Deep cleansing and hydration facial that restores a fresh, natural glow.",
    ),
    make(
      "Bridal Makeup",
      "Makeup",
      120,
      90,
      "photo-1487412947147-5cebf100ffc2",
      "Long-wear bridal makeup with a trial consultation, designed to look flawless in photos.",
    ),
    make(
      "Gel Manicure",
      "Manicure & Pedicure",
      30,
      45,
      "photo-1604654894610-df63bc536371",
      "Nail shaping, cuticle care and chip-resistant gel polish in your choice of colour.",
    ),
    make(
      "Spa Pedicure",
      "Manicure & Pedicure",
      40,
      60,
      "photo-1604654894610-df63bc536371",
      "Relaxing foot soak, exfoliation, massage and polish for soft, refreshed feet.",
    ),
    make(
      "Aromatherapy Massage",
      "Spa & Massage",
      70,
      60,
      "photo-1544161515-4ab6ce6db874",
      "Full-body relaxation massage with warm aromatic oils to melt away stress.",
    ),
  ]);
  console.log("Seeded 8 services");
}

run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => client.close());
