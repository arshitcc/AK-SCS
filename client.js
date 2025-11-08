import net from "net";
import { createInterface } from "readline/promises";
import readline from "node:readline";

const rl = createInterface({
  input: process.stdin,
  output: process.stdin,
});

const app = net.createConnection({ port: 4000 }, async () => {
  let isAuthenticated = false;
  while (!isAuthenticated) {
    const msg = (await rl.question("> ")).trim();

    if (msg) {
      app.write(msg);
      const resp = await new Promise((resolve) =>
        app.once("data", (d) => resolve(d.toString().trim()))
      );

      if (resp && resp.includes("OK")) {
        isAuthenticated = true;
      }
    }
  }

  let isActiveChat = true;
  while (isActiveChat) {
    const msg = (await rl.question("> ")).trim();

    if (msg !== "exit" && msg !== "EXIT") {
      app.write(msg);
      readline.clearLine(process.stdout, 0);
      readline.cursorTo(process.stdout, 0);
      const message = msg.split(" ").slice(1).join(" ");
    } else {
      isActiveChat = false;
      process.exit(1);
    }
  }
});

app.on("data", (data) => {
  const message = data.toString().trim();
  if (message.toUpperCase() === "EXIT") {
    console.log("Connection Timeout !!");
    process.exit(1);
  }
  readline.clearLine(process.stdout, 0);
  readline.cursorTo(process.stdout, 0);
  console.log(message);
  rl.prompt(true);
});

app.on("end", () => {
  rl.close();
});
