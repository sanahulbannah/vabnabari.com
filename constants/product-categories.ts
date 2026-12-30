export const productCategories = [
  {
    id: "1",
    name: "কাপড়",
    attributes: [
      { name: "Fabric", label: "কাপড়ের ধরন", type: "select", options: ["Cotton", "Silk", "Linen", "Georgette"] },
      { name: "Gender", label: "Gender", type: "select", options: ["Men", "Women", "Unisex"] },
      { name: "Material", label: "Material", type: "text" },
    ],
    variantAttributes: [
      { name: "Size", label: "Size", options: ["S", "M", "L", "XL", "XXL"] },
      { name: "Color", label: "Color", options: ["Black", "White", "Red", "Blue"] },
    ],
    units: ["Piece", "Set", "Meter"],
  },
  {
    id: "2",
    name: "গ্যাজেট",
    attributes: [
      { name: "Brand", label: "Brand", type: "text" },
      { name: "Model", label: "Model", type: "text" },
      { name: "Warranty", label: "Warranty", type: "select", options: ["No Warranty", "6 Months", "1 Year", "2 Years"] },
    ],
    variantAttributes: [
      { name: "Storage", label: "Storage", options: ["64GB", "128GB", "256GB", "512GB"] },
      { name: "Color", label: "Color", options: ["Black", "White", "Blue", "Silver"] },
    ],
    units: ["Piece", "Box", "Set"],
  },
  {
    id: "3",
    name: "খাবার",
    attributes: [
      { name: "FoodType", label: "Food Type", type: "select", options: ["Fresh", "Frozen", "Dry Food", "Beverage"] },
      { name: "Brand", label: "Brand", type: "text" },
      { name: "ExpiryDate", label: "Expiry Date", type: "date" },
    ],
    variantAttributes: [
      { name: "Weight", label: "Weight", options: ["250g", "500g", "1kg", "2kg"] },
      { name: "Flavor", label: "Flavor", options: ["Regular", "Chocolate", "Vanilla", "Spicy"] },
    ],
    units: ["Piece", "Pack", "Kg", "Gram", "Liter"],
  },
];