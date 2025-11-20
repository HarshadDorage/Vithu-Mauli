export const menuItems = [
  // Starters
  { id: 'starter-1', name: 'Veg Cutlet', category: 'Starters', price: 90 },
  { id: 'starter-2', name: 'Batata Vada', category: 'Starters', price: 70 },
  { id: 'starter-3', name: 'Kanda Bhaji', category: 'Starters', price: 80 },
  { id: 'starter-4', name: 'Paneer Pakoda', category: 'Starters', price: 110 },
  { id: 'starter-5', name: 'Sabudana Vada', category: 'Starters', price: 90 },
  
  // Soups
  { id: 'soup-1', name: 'Tomato Soup', category: 'Soups', price: 80 },
  { id: 'soup-2', name: 'Sweet Corn Soup', category: 'Soups', price: 90 },
  { id: 'soup-3', name: 'Veg Manchow Soup', category: 'Soups', price: 100 },
  
  // Main Course (Sabzi)
  { id: 'main-1', name: 'Paneer Butter Masala', category: 'Main Course', price: 180 },
  { id: 'main-2', name: 'Veg Kolhapuri', category: 'Main Course', price: 160 },
  { id: 'main-3', name: 'Mix Veg Curry', category: 'Main Course', price: 150 },
  { id: 'main-4', name: 'Bhendi Fry', category: 'Main Course', price: 140 },
  { id: 'main-5', name: 'Baingan Bharta', category: 'Main Course', price: 150 },
  { id: 'main-6', name: 'Methi Mutter Malai', category: 'Main Course', price: 170 },
  { id: 'main-7', name: 'Palak Paneer', category: 'Main Course', price: 180 },
  { id: 'main-8', name: 'Aloo Gobi Masala', category: 'Main Course', price: 150 },

  // Rice & Biryani
  { id: 'rice-1', name: 'Steamed Rice', category: 'Rice & Biryani', price: 100 },
  { id: 'rice-2', name: 'Jeera Rice', category: 'Rice & Biryani', price: 120 },
  { id: 'rice-3', name: 'Veg Pulao', category: 'Rice & Biryani', price: 140 },
  { id: 'rice-4', name: 'Paneer Biryani', category: 'Rice & Biryani', price: 180 },
  { id: 'rice-5', name: 'Curd Rice', category: 'Rice & Biryani', price: 130 },

  // Indian Breads
  { id: 'bread-1', name: 'Chapati', category: 'Indian Breads', price: 20 },
  { id: 'bread-2', name: 'Tandoori Roti', category: 'Indian Breads', price: 25 },
  { id: 'bread-3', name: 'Butter Roti', category: 'Indian Breads', price: 30 },
  { id: 'bread-4', name: 'Naan', category: 'Indian Breads', price: 40 },
  { id: 'bread-5', name: 'Butter Naan', category: 'Indian Breads', price: 50 },
  { id: 'bread-6', name: 'Garlic Naan', category: 'Indian Breads', price: 60 },

  // Snacks & Street Style
  { id: 'snack-1', name: 'Misal Pav', category: 'Snacks & Street Style', price: 90 },
  { id: 'snack-2', name: 'Pav Bhaji', category: 'Snacks & Street Style', price: 100 },
  { id: 'snack-3', name: 'Vada Pav', category: 'Snacks & Street Style', price: 50 },
  { id: 'snack-4', name: 'Poha', category: 'Snacks & Street Style', price: 70 },
  { id: 'snack-5', name: 'Upma', category: 'Snacks & Street Style', price: 70 },

  // Beverages
  { id: 'beverage-1', name: 'Masala Chaas', category: 'Beverages', price: 40 },
  { id: 'beverage-2', name: 'Sweet Lassi', category: 'Beverages', price: 60 },
  { id: 'beverage-3', name: 'Solkadhi', category: 'Beverages', price: 70 },
  { id: 'beverage-4', name: 'Filter Coffee', category: 'Beverages', price: 50 },
  { id: 'beverage-5', name: 'Tea', category: 'Beverages', price: 30 },

  // Desserts
  { id: 'dessert-1', name: 'Gulab Jamun', category: 'Desserts', price: 60 },
  { id: 'dessert-2', name: 'Shrikhand', category: 'Desserts', price: 80 },
  { id: 'dessert-3', name: 'Basundi', category: 'Desserts', price: 100 },
  { id: 'dessert-4', name: 'Amrakhand', category: 'Desserts', price: 90 },
  { id: 'dessert-5', name: 'Ice Cream', category: 'Desserts', price: 70 },
];

export const inventoryItems = [
  { id: '1', name: 'Tomatoes', stock: 20, unit: 'kg', status: 'In Stock' },
  { id: '2', name: 'Mozzarella Cheese', stock: 15, unit: 'kg', status: 'In Stock' },
  { id: '3', name: 'Pasta', stock: 50, unit: 'kg', status: 'In Stock' },
  { id: '4', name: 'Beef Patties', stock: 5, unit: 'packs', status: 'Low Stock' },
  { id: '5', name: 'Lettuce', stock: 8, unit: 'heads', status: 'In Stock' },
  { id: '6', name: 'White Rum', stock: 2, unit: 'bottles', status: 'Low Stock' },
  { id: '7', name: 'Flour', stock: 100, unit: 'kg', status: 'In Stock' },
  { id: '8', name: 'Salmon', stock: 0, unit: 'kg', status: 'Out of Stock' },
];

export const tables = [
  { id: 1, capacity: 2, status: 'Available' },
  { id: 2, capacity: 4, status: 'Occupied' },
  { id: 3, capacity: 2, status: 'Reserved' },
  { id: 4, capacity: 6, status: 'Available' },
  { id: 5, capacity: 4, status: 'Available' },
  { id: 6, capacity: 8, status: 'Occupied' },
  { id: 7, capacity: 2, status: 'Available' },
  { id: 8, capacity: 4, status: 'Available' },
];

export const staffMembers = [
  {
    id: '1',
    name: 'Alice Johnson',
    role: 'Manager',
    email: 'alice.j@example.com',
    phone: '123-456-7890',
    joinDate: '2022-01-15',
  },
  {
    id: '2',
    name: 'Bob Williams',
    role: 'Chef',
    email: 'bob.w@example.com',
    phone: '123-456-7891',
    joinDate: '2022-03-20',
  },
  {
    id: '3',
    name: 'Charlie Brown',
    role: 'Waiter',
    email: 'charlie.b@example.com',
    phone: '123-456-7892',
    joinDate: '2023-05-10',
  },
  {
    id: '4',
    name: 'Diana Miller',
    role: 'Waiter',
    email: 'diana.m@example.com',
    phone: '123-456-7893',
    joinDate: '2023-06-01',
  },
];

export const orders = [
  {
    id: 'ORD-001',
    table: 2,
    items: 3,
    amount: 45.99,
    status: 'Served',
    timestamp: '15 mins ago',
  },
  {
    id: 'ORD-002',
    table: 6,
    items: 5,
    amount: 82.5,
    status: 'Preparing',
    timestamp: '5 mins ago',
  },
  {
    id: 'ORD-003',
    table: 1,
    items: 2,
    amount: 22.5,
    status: 'Billed',
    timestamp: '1 hour ago',
  },
   {
    id: 'ORD-004',
    table: 5,
    items: 1,
    amount: 14.00,
    status: 'Preparing',
    timestamp: '2 mins ago',
  },
];

export const salesData = [
  { name: 'Mon', revenue: 4000 },
  { name: 'Tue', revenue: 3000 },
  { name: 'Wed', revenue: 2000 },
  { name: 'Thu', revenue: 2780 },
  { name: 'Fri', revenue: 1890 },
  { name: 'Sat', revenue: 2390 },
  { name: 'Sun', revenue: 3490 },
];
