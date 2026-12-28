// The menu, from The Mountain Flame price list (3 pages, December 2026). Prices in PKR.
//
// Each category has a list of items. An item has:
//   id       unique, lowercase, no spaces (used to track the cart)
//   name     shown on the menu
//   desc     one short line (optional)
//   price    for items with a single price
//   options  instead of price, for items sold in sizes: [{ label, price }]
//   tag      small label such as 'Special' (optional)
//   image    photo path, e.g. 'images/menu/<id>.jpg' (optional, square, ~480px)

const halfFull = (half, full) => [{ label: 'Half', price: half }, { label: 'Full', price: full }];
const full = (price) => [{ label: 'Full', price }];

window.MENU = [
  {
    category: 'TM Flame Special',
    featured: true, // large photo cards
    items: [
      { id: 'grilled-rahu-fish', image: 'images/menu/grilled-rahu-fish.jpg', name: 'Grilled Rahu Fish', tag: 'Seasonal', options: halfFull(1345, 2445) },
      { id: 'peshawari-maghaz-karahi', image: 'images/menu/peshawari-maghaz-karahi.jpg', name: 'Peshawari Maghaz Karahi', options: full(2645) },
      { id: 'lamb-ribs-pulao', image: 'images/menu/lamb-ribs-pulao.jpg', name: 'Lamb Ribs with Pulao', options: full(5445) },
    ],
  },
  {
    category: 'Lamb',
    items: [
      { id: 'lamb-shinwari-karahi', name: 'Lamb Shinwari Karahi', options: halfFull(2945, 5245) },
      { id: 'lamb-shinwari-karahi-special', name: 'Lamb Shinwari Karahi', tag: 'Special', options: full(5845) },
      { id: 'lamb-sulemani-karahi', name: 'Lamb Sulemani Karahi', options: halfFull(2945, 5245) },
      { id: 'lamb-sulemani-karahi-special', name: 'Lamb Sulemani Karahi', tag: 'Special', options: full(5845) },
      { id: 'lamb-shinwari-qeema', name: 'Lamb Shinwari Qeema', options: halfFull(2945, 5245) },
      { id: 'lamb-sulemani-qeema', name: 'Lamb Sulemani Qeema', options: halfFull(2945, 5245) },
      { id: 'lamb-namkeen-rosh', name: 'Lamb Namkeen Rosh', options: full(5245) },
      { id: 'lamb-masala-rosh', name: 'Lamb Masala Rosh', options: full(5245) },
      { id: 'lamb-namkeen-tikka', name: 'Lamb Namkeen Tikka', options: halfFull(2945, 5245) },
    ],
  },
  {
    category: 'Tandoor',
    items: [
      { id: 'afghani-naan', name: 'Afghani Naan', price: 225 },
    ],
  },
  {
    category: 'Mutton',
    items: [
      { id: 'mutton-shinwari-karahi', name: 'Mutton Shinwari Karahi', options: halfFull(3145, 5845) },
      { id: 'mutton-sulemani-karahi', name: 'Mutton Sulemani Karahi', options: halfFull(3145, 5845) },
      { id: 'mutton-shinwari-qeema', name: 'Mutton Shinwari Qeema', options: halfFull(3145, 5845) },
      { id: 'mutton-namkeen-tikka', name: 'Mutton Namkeen Tikka', options: halfFull(3145, 5845) },
    ],
  },
  {
    category: 'Chicken',
    items: [
      { id: 'chicken-shinwari-karahi', name: 'Chicken Shinwari Karahi', options: halfFull(1545, 2745) },
      { id: 'chicken-seekh-kebab', name: 'Chicken Seekh Kebab', options: full(1845) },
      { id: 'chicken-tikka-boti', name: 'Chicken Tikka Boti', options: full(1845) },
      { id: 'chicken-malai-boti', name: 'Chicken Malai Boti', options: full(2145) },
    ],
  },
  {
    category: 'Beef',
    items: [
      { id: 'beef-chappal-kebab', name: 'Beef Chappal Kebab', options: halfFull(1745, 2845) },
      { id: 'beef-seekh-kebab', name: 'Beef Seekh Kebab', options: full(2445) },
      { id: 'beef-kabli-pulao', name: 'Beef Kabli Pulao', options: full(2245) },
      { id: 'plain-kabli-pulao', name: 'Plain Kabli Pulao', options: full(1145) },
    ],
  },
  {
    category: 'Desserts',
    items: [
      { id: 'gulab-jamun', name: 'Gulab Jaman', price: 445 },
      { id: 'toothi', name: 'Toothi', price: 445 },
    ],
  },
  {
    category: 'Platter',
    items: [
      { id: 'mountain-flame-platter', name: 'TMF Platter', tag: 'For sharing',
        desc: 'Chicken Seekh Kebab · Beef Seekh Kebab · Chicken Tikka Boti · Chicken Malai Boti · Beef Chappal Kebab · Plain Kabli Pulao · Mint Raita',
        options: [{ label: '3–4 persons', price: 7945 }, { label: '6–8 persons', price: 13745 }] },
    ],
  },
  {
    category: 'Sides',
    items: [
      { id: 'mint-raita', name: 'Mint Raita', price: 325 },
      { id: 'zeera-raita', name: 'Zeera Raita', price: 325 },
      { id: 'green-sauce', name: 'Green Sauce', price: 125 },
      { id: 'tomato-sauce', name: 'Tomato Sauce', price: 125 },
      { id: 'fresh-salad', name: 'Fresh Salad', price: 325 },
    ],
  },
  {
    category: 'Drinks',
    items: [
      { id: 'soft-drink', name: 'Soft Drink', options: [{ label: 'Regular', price: 245 }, { label: 'Zero', price: 265 }] },
      { id: 'mint-margarita', name: 'Mint Margarita', price: 545 },
      { id: 'blue-lagoon', name: 'Blue Lagoon', price: 545 },
      { id: 'fresh-lime', name: 'Fresh Lime', price: 345 },
      { id: 'water', name: 'Water', options: [{ label: 'Small', price: 145 }, { label: 'Large', price: 245 }] },
      { id: 'peshawari-qahwa', name: 'Peshawari Qahwa', price: 215 },
    ],
  },
];
