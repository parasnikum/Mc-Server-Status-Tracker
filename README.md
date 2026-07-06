# Minecraft Server Status Tracker Bot 🧊

[![Discord.js](https://img.shields.io/badge/discord.js-v14-blue?logo=discord&logoColor=white)](https://discord.js.org/)
[![Node.js](https://img.shields.io/badge/node.js-%3E%3D%2018.x-green?logo=node.js&logoColor=white)](https://nodejs.org/)
[![MySQL](https://img.shields.io/badge/database-MySQL-orange?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Docker](https://img.shields.io/badge/docker-ready-blue?logo=docker&logoColor=white)](https://www.docker.com/)

A powerful, real-time Minecraft Server Status Tracker Bot for Discord. It features auto-refreshing live dashboard embeds, support for both Java and Bedrock editions, command authorization whitelists, and a persistent MySQL database backend.

---

## 📸 Previews

### Live Status Dashboard
Shows active online players, max capacity, a visual occupancy percentage bar, server edition, ping latency, version, and the live MOTD (Message of the Day).
![Live Status Dashboard](assets/dashboard-preview.png)

### Slash Commands
Easy-to-use slash commands for adding, removing, refreshing, and managing monitoring configurations.
![Slash Commands](assets/slash-commands.png)

### Dynamic Command Options
Tailored configuration options (e.g. host, port, edition, and display name) directly within Discord's UI.
![Server Add Command](assets/server-add.png)

---

## ✨ Features

- 🔄 **Auto-Refreshing Dashboard**: Embeds dynamically update at a configurable interval (default: 30 seconds) to display the latest server status.
- ☕/⛰️ **Dual-Edition Support**: Automatically query both **Minecraft Java** and **Bedrock** servers.
- 📊 **Detailed Statistics**: Real-time tracking of:
  - Online player count and server capacity.
  - Interactive occupancy percentage graph.
  - Server ping latency.
  - Active version details.
  - Server MOTD.
- 🔒 **Command Permissions Control**: Built-in permission command line to whitelist specific roles or users (or `@everyone`) to perform administrative tasks.
- 📦 **Docker Database Deployment**: Run your database quickly with the included Docker Compose configuration.

---

## 🛠️ Technology Stack

- **Core Runtime**: [Node.js](https://nodejs.org/) (JavaScript)
- **Discord Integration**: [Discord.js (v14)](https://discord.js.org/)
- **Query Builder & Migrations**: [Knex.js](https://knexjs.org/)
- **Database Driver**: [mysql2](https://github.com/sidorares/node-mysql2)
- **Log Management**: [Winston Logger](https://github.com/winstonjs/winston)
- **Containerization**: [Docker Compose](https://docs.docker.com/compose/)

---

## 🚀 Setup & Installation

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher)
- [Docker & Docker Compose](https://docs.docker.com/get-docker/) (or a running MySQL server)
- A Discord Bot Token (Create one on the [Discord Developer Portal](https://discord.com/developers/applications))

### 2. Clone and Install Dependencies
```bash
# Clone the repository
git clone https://github.com/your-username/mc-server-status-tracker.git
cd mc-server-status-tracker

# Install required packages
npm install
```

### 3. Environment Configuration
Create a `.env` file in the root directory based on the `.env.example` file:
```env
DISCORD_TOKEN=your_discord_bot_token_here
DISCORD_CLIENT_ID=your_discord_client_id_here

# Database credentials
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3307
MYSQL_USER=mc_status_bot_user
MYSQL_PASSWORD=mc_status_bot_password
MYSQL_DATABASE=mc_status_bot

# Poller Configuration
POLL_INTERVAL_MS=30000

# Logging
LOG_LEVEL=info
DEBUG=false
```

### 4. Start the Database
Spin up the preconfigured MySQL container using Docker:
```bash
docker compose up -d
```

### 5. Running Migrations
The bot handles database migrations automatically upon start, but you can also run them manually using:
```bash
npm run migrate
```

### 6. Run the Bot
To run in **development mode** (with hot-reload via nodemon):
```bash
npm run dev
```

To run in **production mode**:
```bash
npm start
```

---

## 🎮 Slash Commands

| Command | Description |
|---|---|
| `/server add` | Add a Minecraft server to monitor (Host, Port, Edition, Name) |
| `/server remove` | Remove a Minecraft server from monitoring |
| `/server dashboard` | Create or move the live status dashboard to a channel |
| `/server refresh` | Force refresh the dashboard immediately |
| `/server permissions add` | Whitelist a role, user, or `@everyone` for staff commands |
| `/server permissions remove` | Remove a whitelist entry |
| `/server permissions list` | List all currently whitelisted roles and users |
