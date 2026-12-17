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
    const stdin = process.stdin;
    const stdout = process.stdout;

    if (!stdin.isTTY || !stdin.setRawMode) {
      return reject(new Error("Run directly in an interactive terminal."));
    }

    stdout.write(question);
    let value = "";

    stdin.setRawMode(true);
    stdin.resume();

    function onData(key) {
      if (key.toString() === "\u0003") {
        stdin.setRawMode(false);
        stdin.removeListener("data", onData);
        return reject(new Error("Cancelled."));
      }

      if (key.toString() === "\r" || key.toString() === "\n") {
        stdout.write("\n");
        stdin.setRawMode(false);
        stdin.removeListener("data", onData);
        return resolve(value);
      }

      if (key.toString() === "\u007f" || key.toString() === "\b") {
        value = value.slice(0, -1);
      } else if (key[0] >= 32) {
        value += key.toString();
      }
    }

    stdin.on("data", onData);
  });
}

async function main() {
  const branch = await prisma.branch.findFirst({
    where: { id: BRANCH_ID, isActive: true }
  });

  if (!branch) throw new Error("Active Main Branch not found.");

  const name = await ask("Admin name: ");
  const email = (await ask("Admin email: ")).toLowerCase();
  const password = await askHidden("Admin password (hidden): ");

  if (!name || !email.includes("@")) throw new Error("Invalid name or email.");
  if (password.length < 12 || password.length > 128) {
    throw new Error("Password must be 12–128 characters.");
  }

  const existing = await prisma.staffUser.findUnique({ where: { email } });
  if (existing) throw new Error("This email already has a staff account.");

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.staffUser.create({
    data: {
      name,
      email,
      passwordHash,
      role: StaffRole.ADMIN,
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

  console.log("\nAdmin account created:");
  console.log(user);
}

main()
  .catch(error => {
    console.error("\nAdmin creation failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
