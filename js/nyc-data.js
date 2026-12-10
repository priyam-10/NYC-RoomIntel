export const BOROUGH_META = {
  overview: {
    label: "All 5 NYC Boroughs",
    lat: 40.7128,
    lon: -74.006,
    medianPrice: "$165",
    dominant: "Entire home/apt",
    cameraPos: [2.2, 5.2, 20.5],
    target: [-0.8, 3.0, 0.0],
  },
  Manhattan: {
    label: "Manhattan",
    lat: 40.7831,
    lon: -73.9712,
    medianPrice: "$195",
    dominant: "Entire home/apt",
    cameraPos: [-3, 10, 15],
    target: [-2.2, 3.2, -1],
    defaultNeighbourhood: "SoHo",
  },
  Brooklyn: {
    label: "Brooklyn",
    lat: 40.6782,
    lon: -73.9442,
    medianPrice: "$128",
    dominant: "Private room",
    cameraPos: [8, 8.5, 16],
    target: [4.2, 1.8, 3.5],
    defaultNeighbourhood: "Williamsburg",
  },
  Queens: {
    label: "Queens",
    lat: 40.7282,
    lon: -73.7949,
    medianPrice: "$98",
    dominant: "Private room",
    cameraPos: [14, 9, 10],
    target: [9.5, 1.6, -2.5],
    defaultNeighbourhood: "Astoria",
  },
  Bronx: {
    label: "Bronx",
    lat: 40.8448,
    lon: -73.8648,
    medianPrice: "$85",
    dominant: "Private room",
    cameraPos: [5, 10, -14],
    target: [2.5, 1.5, -10.5],
    defaultNeighbourhood: "Mott Haven",
  },
  "Staten Island": {
    label: "Staten Island",
    lat: 40.5795,
    lon: -74.1502,
    medianPrice: "$94",
    dominant: "Private room",
    cameraPos: [-15, 8.5, 16],
    target: [-10.5, 1.2, 9.5],
    defaultNeighbourhood: "St. George",
  },
};

export const NEIGHBOURHOODS_BY_BOROUGH = {
  Manhattan: [
    { name: "SoHo", lat: 40.7233, lon: -74.0030 },
    { name: "Chelsea", lat: 40.7465, lon: -74.0014 },
    { name: "Midtown", lat: 40.7549, lon: -73.9840 },
    { name: "East Village", lat: 40.7265, lon: -73.9815 },
    { name: "West Village", lat: 40.7358, lon: -74.0036 },
    { name: "Upper East Side", lat: 40.7736, lon: -73.9566 },
    { name: "Upper West Side", lat: 40.7870, lon: -73.9754 },
    { name: "Harlem", lat: 40.8116, lon: -73.9465 },
    { name: "Lower East Side", lat: 40.7150, lon: -73.9843 },
    { name: "Hell's Kitchen", lat: 40.7638, lon: -73.9918 },
    { name: "Financial District", lat: 40.7075, lon: -74.0113 },
    { name: "Tribeca", lat: 40.7163, lon: -74.0086 },
    { name: "Washington Heights", lat: 40.8417, lon: -73.9394 },
  ],
  Brooklyn: [
    { name: "Williamsburg", lat: 40.7081, lon: -73.9571 },
    { name: "Bedford-Stuyvesant", lat: 40.6872, lon: -73.9418 },
    { name: "Bushwick", lat: 40.6944, lon: -73.9213 },
    { name: "Park Slope", lat: 40.6710, lon: -73.9814 },
    { name: "DUMBO", lat: 40.7033, lon: -73.9881 },
    { name: "Crown Heights", lat: 40.6694, lon: -73.9422 },
    { name: "Greenpoint", lat: 40.7245, lon: -73.9419 },
    { name: "Fort Greene", lat: 40.6921, lon: -73.9742 },
    { name: "Carroll Gardens", lat: 40.6795, lon: -73.9992 },
    { name: "Sunset Park", lat: 40.6455, lon: -74.0124 },
  ],
  Queens: [
    { name: "Astoria", lat: 40.7644, lon: -73.9235 },
    { name: "Long Island City", lat: 40.7447, lon: -73.9485 },
    { name: "Flushing", lat: 40.7675, lon: -73.8331 },
    { name: "Sunnyside", lat: 40.7433, lon: -73.9196 },
    { name: "Jackson Heights", lat: 40.7557, lon: -73.8831 },
    { name: "Jamaica", lat: 40.7027, lon: -73.7890 },
    { name: "Forest Hills", lat: 40.7181, lon: -73.8448 },
    { name: "Ridgewood", lat: 40.7043, lon: -73.9018 },
  ],
  Bronx: [
    { name: "Mott Haven", lat: 40.8091, lon: -73.9229 },
    { name: "Fordham", lat: 40.8615, lon: -73.8985 },
    { name: "Concourse", lat: 40.8278, lon: -73.9225 },
    { name: "Riverdale", lat: 40.9006, lon: -73.9064 },
    { name: "Kingsbridge", lat: 40.8787, lon: -73.9051 },
    { name: "Pelham Bay", lat: 40.8505, lon: -73.8286 },
  ],
  "Staten Island": [
    { name: "St. George", lat: 40.6437, lon: -74.0736 },
    { name: "Tompkinsville", lat: 40.6373, lon: -74.0762 },
    { name: "Stapleton", lat: 40.6272, lon: -74.0757 },
    { name: "Great Kills", lat: 40.5543, lon: -74.1515 },
    { name: "Tottenville", lat: 40.5084, lon: -74.2449 },
  ],
};

export const LISTING_PRESETS = {
  "soho-loft": {
    label: "SoHo Cast-Iron Loft",
    neighbourhood_group: "Manhattan",
    neighbourhood: "SoHo",
    latitude: 40.7233,
    longitude: -74.0030,
    price: 245,
    minimum_nights: 4,
    number_of_reviews: 42,
    reviews_per_month: 1.35,
    calculated_host_listings_count: 1,
    availability_365: 185,
  },
  "brooklyn-suite": {
    label: "Williamsburg Brownstone Room",
    neighbourhood_group: "Brooklyn",
    neighbourhood: "Williamsburg",
    latitude: 40.7081,
    longitude: -73.9571,
    price: 88,
    minimum_nights: 2,
    number_of_reviews: 76,
    reviews_per_month: 2.65,
    calculated_host_listings_count: 2,
    availability_365: 140,
  },
  "east-village-shared": {
    label: "East Village Shared Bunk Loft",
    neighbourhood_group: "Manhattan",
    neighbourhood: "East Village",
    latitude: 40.7265,
    longitude: -73.9815,
    price: 44,
    minimum_nights: 1,
    number_of_reviews: 18,
    reviews_per_month: 0.9,
    calculated_host_listings_count: 8,
    availability_365: 310,
  },
  "astoria-private": {
    label: "Astoria Sunlit Suite",
    neighbourhood_group: "Queens",
    neighbourhood: "Astoria",
    latitude: 40.7644,
    longitude: -73.9235,
    price: 78,
    minimum_nights: 2,
    number_of_reviews: 54,
    reviews_per_month: 2.1,
    calculated_host_listings_count: 2,
    availability_365: 210,
  },
  "midtown-penthouse": {
    label: "Midtown Executive Residence",
    neighbourhood_group: "Manhattan",
    neighbourhood: "Midtown",
    latitude: 40.7549,
    longitude: -73.9840,
    price: 380,
    minimum_nights: 30,
    number_of_reviews: 12,
    reviews_per_month: 0.45,
    calculated_host_listings_count: 14,
    availability_365: 260,
  },
};

export const ROOM_CLASS_DETAILS = {
  "Entire home/apt": {
    title: "Entire Home / Apartment Layout",
    image: "assets/images/room-entire-apt.jpg",
    description:
      "Full private unit inferred from elevated nightly pricing, longer minimum-stay rules, and prime NYC residential coordinates.",
    accent: "#f59e0b",
  },
  "Private room": {
    title: "Private Room Suite Layout",
    image: "assets/images/room-private-suite.jpg",
    description:
      "Dedicated private bedroom inside a shared NYC residence, driven by moderate pricing and active review cadence.",
    accent: "#2dd4bf",
  },
  "Shared room": {
    title: "Shared Room Loft Layout",
    image: "assets/images/shared-loft.jpg",
    description:
      "Shared sleeping quarters inferred from budget-accessible nightly pricing, short minimum stays, and multi-listing host patterns.",
    accent: "#fb7185",
  },
};

/**
 * Deterministic fallback simulation calibrated to the NYC Airbnb dataset
 * used strictly when the local FastAPI server is unreachable.
 */
export function simulatePrediction(features) {
  const price = Number(features.price) || 100;
  const minNights = Number(features.minimum_nights) || 1;
  const hostCount = Number(features.calculated_host_listings_count) || 1;
  const avail = Number(features.availability_365) || 0;
  const borough = features.neighbourhood_group;

  let scoreEntire = 0.2;
  let scorePrivate = 0.4;
  let scoreShared = -1.2;

  if (price >= 165) scoreEntire += 2.1;
  else if (price >= 120) scoreEntire += 1.05;
  else if (price <= 60) scoreShared += 1.65;

  if (price >= 65 && price < 145) scorePrivate += 1.35;
  if (price < 55) scorePrivate += 0.4;

  if (minNights >= 5) scoreEntire += 0.9;
  if (minNights === 1 && price < 65) scoreShared += 1.05;
  if (hostCount >= 5 && price < 65) scoreShared += 1.1;
  if (avail > 270 && price < 65) scoreShared += 0.65;

  if (borough === "Manhattan" && price >= 140) scoreEntire += 0.55;
  if (borough === "Queens" || borough === "Bronx") scorePrivate += 0.45;

  const exps = [Math.exp(scoreEntire), Math.exp(scorePrivate), Math.exp(scoreShared)];
  const sum = exps[0] + exps[1] + exps[2];
  const probs = exps.map((v) => Number((v / sum).toFixed(4)));
  const classes = ["Entire home/apt", "Private room", "Shared room"];
  const maxIdx = probs.indexOf(Math.max(...probs));

  return {
    Predicted_room_type: classes[maxIdx],
    Probability: probs,
    Classes: classes,
  };
}
