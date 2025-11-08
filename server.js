import net from "net";

const users = new Map();
const IDLE_TIMEOUT_MS = 60_000;
const IDLE_CHECK_INTERVAL_MS = 10_000;

const server = net.createServer();

server.on("connection", (socket) => {
  socket.lastActivity = Date.now();

  socket.on("data", (data) => {
    socket.lastActivity = Date.now();
    const prompt = data.toString();
    const parts = prompt.split(" ").filter(Boolean);
    const cmd = parts[0].toUpperCase();

    switch (cmd.toUpperCase()) {
      case "LOGIN": {
        const username = parts.slice(1).join(" ");
        if (users.has(username)) {
          socket.write(`> ERR username-taken\n`);
        } else {
          socket.username = username;
          users.set(username, socket);
          console.log(`> INFO ${username} connected`);
          socket.write(`> OK\n`);
        }
        return;
      }

      case "MSG": {
        const message = parts.slice(1).join(" ");
        for (const [username, sock] of users) {
          if (username !== socket.username) {
            sock.write(`> MSG ${socket.username} ${message}\n`);
          }
        }
        return;
      }

      case "WHO": {
        for (const [username] of users) {
          if (username !== socket.username) {
            socket.write(`> USER ${username}\n`);
          }
        }
        return;
      }

      case "DM": {
        const username = parts[1];
        const message = parts.slice(2).join(" ");
        const reciever = users.get(username);
        if (reciever) {
          reciever.write(`> DM FROM ${socket.username} ${message}\n`);
        }
        return;
      }

      default: {
        return;
      }
    }
  });

  socket.on("end", () => {
    if (socket.username) {
      for (const [username, sock] of users) {
        if (username !== socket.username) {
          sock.write(`> INFO ${socket.username} disconnected\n`);
        }
      }
      console.log(`${socket.username} disconnected`);
      users.delete(socket.username);
      socket.username = null;
    }
  });

  setInterval(() => {
    const now = Date.now();
    if (now - socket.lastActivity > IDLE_TIMEOUT_MS) {
      socket.write("EXIT");
      socket.end();
    }
  }, IDLE_CHECK_INTERVAL_MS);
});

const PORT = process.env.PORT ?? 4000;

server.listen(PORT, () => {
  console.log(`Server is running on PORT : ${PORT}`);
});
