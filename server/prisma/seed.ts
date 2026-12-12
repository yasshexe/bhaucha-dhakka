import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const menu = [
  {
    name: "Snacks / Nashta",
    items: [
      ["Pohe", "30"],
      ["Sabudana Khichdi + Dahi Chatni", "50"],
      ["Bread Patties", "40"],
      ["Bun Maska", "50"],
      ["Vada Pav", "20"],
      ["Bread Butter", "40"],
      ["Bread Jam Butter", "50"],
      ["1 Tea Full + 1 Bun Maska Combo", "65"],
      ["1 Tea Regular + 2 Vada Pav", "50"],
    ],
  },
  {
    name: "Burgers",
    items: [
      ["Chatpata Veg Burger (S)", "79"],
      ["Chatpata Veg Burger (L)", "99"],
      ["Paneer Delight Burger (S)", "109"],
      ["Paneer Delight Burger (L)", "119"],
      ["Bhau's Special Maharaja King Burger", "149"],
    ],
  },
  {
    name: "Sandwiches",
    items: [
      ["Plain Chutney Sandwich", "59"],
      ["Cold Cucumber Sandwich", "69"],
      ["Cheese Chutney Grilled Sandwich", "79"],
      ["Classic Veg Cheese Grilled Sandwich", "99"],
      ["Classic Bombay Masala Cheese Sandwich", "99"],
      ["Corn Cheese Grilled Sandwich", "99"],
      ["Corn Garlic Cheese Grilled Sandwich", "109"],
      ["Corn Chilly Garlic Cheese Grilled Sandwich", "109"],
      ["Paneer Tandoori Grilled Sandwich", "119"],
      ["Chocolate Grilled Sandwich", "119"],
    ],
  },
  {
    name: "Bhau's Special",
    items: [
      ["Spl. Misal Pav", "61"],
      ["Spl. Amul Butter Pav Bhaji", "71"],
      ["Spl. Amul Butter Pulav", "81"],
      ["Pav Jodi", "10"],
      ["Amul Butter Pav Jodi", "20"],
      ["1 Pav Bhaji + 1 Pulav + Masala Papad", "191"],
    ],
  },
  {
    name: "Beverages",
    items: [
      ["Tea / Chaha Regular", "15"],
      ["Tea / Chaha Full", "20"],
      ["Hot Coffee", "25"],
      ["Cold Coffee", "45"],
      ["Spl. Thick Coffee", "50"],
      ["Thick Coffee with Crush", "60"],
    ],
  },
  {
    name: "Pizza Ka Majaa",
    items: [
      ["Bread Pizza", "79"],
      ["Margherita Pizza", "119"],
      ["Veg Farmhouse Pizza", "149"],
      ["Mushroom Pizza", "149"],
      ["Corn Cheese Pizza", "159"],
      ["Paneer Pizza", "169"],
      ["Paneer Tandoori Pizza", "179"],
      ["Peri Peri Paneer Pizza", "179"],
      ["Rustica Pizza", "199"],
      ["Double Cheese Pizza", "199"],
    ],
  },
  {
    name: "Little Bites",
    items: [
      ["Veg Maggie", "70"],
      ["Veg Cheese Maggie", "80"],
      ["Red Sauce Pasta", "120"],
      ["White Sauce Pasta", "130"],
      ["Cheese Bowl Shot", "90"],
    ],
  },
  {
    name: "Combo",
    items: [
      ["Cold Coffee + Peri Peri Fries + Classic Veg Cheese Grilled Sandwich", "209"],
      ["4 Cold Coffee + 1 Peri Peri Fries", "249"],
      ["Chatpata Veg Burger (S) + Veg Cheese Grilled Sandwich + Peri Peri Fries", "249"],
      ["Paneer Tandoori Pizza + Paneer Tandoori Sandwich + Peri Peri Fries", "349"],
      ["4 Cold Coffee + 1 Bombay Masala Sandwich + Paneer Tandoori Pizza", "399"],
    ],
  },
  {
    name: "Crunchy Bites",
    items: [
      ["French Fries Salted", "70"],
      ["French Fries Peri Peri Masala", "90"],
      ["Masala Papad", "50"],
    ],
  },
  {
    name: "Special Veg Thali",
    items: [
      ["3 Chapati + Dal-Bhat + 2 Bhaji + Papad + Achar", "99"],
    ],
  },
] as const;

async function main() {
  const restaurant = await prisma.restaurant.upsert({
    where: { slug: "bhaucha-dhakka" },
    update: { name: "Hotel Bhaucha Dhakka", isActive: true },
    create: { name: "Hotel Bhaucha Dhakka", slug: "bhaucha-dhakka" },
  });

  const branch = await prisma.branch.upsert({
    where: {
      restaurantId_slug: {
        restaurantId: restaurant.id,
        slug: "main-branch",
      },
    },
    update: { name: "Main Branch", isActive: true },
    create: {
      restaurantId: restaurant.id,
      name: "Main Branch",
      slug: "main-branch",
      phone: "9082926028",
    },
  });

  for (let tableNumber = 1; tableNumber <= 10; tableNumber += 1) {
    await prisma.diningTable.upsert({
      where: {
        branchId_name: {
          branchId: branch.id,
          name: `Table ${tableNumber}`,
        },
      },
      update: { isActive: true },
      create: {
        branchId: branch.id,
        name: `Table ${tableNumber}`,
      },
    });
  }

  let itemCount = 0;

  for (let categoryIndex = 0; categoryIndex < menu.length; categoryIndex += 1) {
    const categoryData = menu[categoryIndex];
    const category = await prisma.category.upsert({
      where: {
        branchId_name: {
          branchId: branch.id,
          name: categoryData.name,
        },
      },
      update: { sortOrder: categoryIndex, isActive: true },
      create: {
        branchId: branch.id,
        name: categoryData.name,
        sortOrder: categoryIndex,
      },
    });

    for (const [name, price] of categoryData.items) {
      const existing = await prisma.menuItem.findFirst({
        where: { branchId: branch.id, categoryId: category.id, name },
      });

      if (existing) {
        await prisma.menuItem.update({
          where: { id: existing.id },
          data: { price, isAvailable: true, isVeg: true },
        });
      } else {
        await prisma.menuItem.create({
          data: {
            branchId: branch.id,
            categoryId: category.id,
            name,
            price,
            isVeg: true,
            isAvailable: true,
          },
        });
      }

      itemCount += 1;
    }
  }

  console.log(
    `Seed complete: ${restaurant.name}, ${branch.name}, 10 tables, ${menu.length} categories, ${itemCount} menu items.`,
  );
}

main()
  .catch((error) => {
    console.error("Database seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
