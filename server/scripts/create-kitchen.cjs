const readline = require("node:readline");
const bcrypt = require("bcryptjs");
const { PrismaClient, StaffRole } = require("@prisma/client");

const prisma = new PrismaClient();
const BRANCH_ID = "cmxku6q7n0002vh3g494yqrt8";

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => rl.question(question, answer => {
    rl.close();
    resolve(answer.trim());
  }));
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || !input.setRawMode) {
      return reject(new Error("Use an interactive terminal."));
    }

    process.stdout.write(question);
    let value = "";
    input.setRawMode(true);
    input.resume();

    function onData(key) {
      const char = key.toString();

      if (char === "\u0003") {
        input.setRawMode(false);
        input.removeListener("data", onData);
        return reject(new Error("Cancelled."));
      }

      if (char === "\r" || char === "\n") {
        process.stdout.write("\n");
        input.setRawMode(false);
        input.removeListener("data", onData);
        return resolve(value);
      }

      if (char === "\u007f" || char === "\b") {
        value = value.slice(0, -1);
      } else if (key[0] >= 32) {
        value += char;
      }
    }

    input.on("data", onData);
  });
}

async function main() {
  const branch = await prisma.branch.findFirst({
    where: { id: BRANCH_ID, isActive: true }
  });
  if (!branch) throw new Error("Active Main Branch not found.");

  const name = await ask("Kitchen staff name: ");
  const email = (await ask("Kitchen staff email: ")).toLowerCase();
  const password = await askHidden("Kitchen password (hidden): ");

  if (!name || !email.includes("@")) throw new Error("Invalid name or email.");
  if (password.length < 12 || password.length > 128) {
    throw new Error("Password must be 12–128 characters.");
  }

  const existing = await prisma.staffUser.findUnique({ where: { email } });
  if (existing) throw new Error("This email already has a staff account.");

  const user = await prisma.staffUser.create({
    data: {
      name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: StaffRole.KITCHEN,
      branchId: BRANCH_ID,
      isActive: true
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      branch: { select: { name: true } }
    }
  });

  console.log("\nKitchen account created:");
  console.log(user);
}

main()
  .catch(error => {
    console.error("\nKitchen account creation failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
