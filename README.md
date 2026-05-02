# Neocom

**Online MMORPG** — 3D Isometric Cyberpunk Browser Game

> The year is 2016. The end of the world started in 2012. The planet is now called **Metacortex**. People are struggling with everyday life since the end is near. Enter **THE WORLD** and survive.

## Features

- **No sign-up required** — every player comes to life when entering the game and dies when disconnecting
- **Isometric 3D view** with cyberpunk + East European aesthetic
- **Real-time multiplayer** via WebSocket
- **Point system**: Honor (RED), Talent (BLUE), Utility (ORANGE) → Street Credits
- **3 Backpacks** with 10 slots each: Armor & Weapons, Crafting Materials, Crafted Objects
- **WoW-inspired UI**: ornate stat bars, inventory panels, minimap with fog of war
- **Console commands**: `/help`, `/say`, `/stats`
- **Player identity**: 5-digit ID linked to IP, auto-deleted on disconnect or 10min idle

## Controls

- **Right-click**: Move to location
- **Left-click on player**: Attack
- **Left-click on item**: Pick up
- **Mouse wheel**: Zoom in/out
- **Enter**: Focus chat console
- **Ctrl+Enter**: Send chat message

## Quick Start

```bash
npm install
npm start
```

Then open `http://localhost:3000` in your browser.

## Tech Stack

- **Backend**: Node.js + Express + ws (WebSocket)
- **Frontend**: Vanilla HTML5 Canvas + CSS + JavaScript (single file)
- **Font**: MedievalSharp (Google Fonts)

## Contributing

This is an open project! Clone the repo, make changes, and submit a pull request. Multiple developers can collaborate on the codebase.

## World Lore

- **THE WORLD**: The entirety of the grid containing all players, items, and everything in Metacortex
- **Player**: A human accessing THE WORLD via browser. Each gets a unique 5-digit identifier
- **Grid**: The shared map composed of 1x1 meter parcels (1 meter = 300 pixels)
- **Street Credits**: Combined score from Honor + Talent + Utility points

## License

MIT
