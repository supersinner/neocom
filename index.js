
const express = require('express');
const http = require('http');
const WebSocket = require('ws');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const players = new Map(); // Map to store connected players
const worldItems = []; // Array to store world items

// Serve static files from the 'public' folder
app.use(express.static('public'));

// Generate a random 5-digit numeric ID
function generatePlayerId() {
    let id;
    do {
        id = Math.floor(10000 + Math.random() * 90000).toString();
    } while (players.has(id));
    return id;
}

// Generate a random color within the specified range
function calculateStreetCredits(stats) {
    return stats.honorPoints + stats.talentPoints + stats.utilityPoints;
}

function generateRandomColor() {
    const r = Math.floor(Math.random() * 128) + 128; // 128-255
    const g = Math.floor(Math.random() * 129);      // 0-128
    const b = Math.floor(Math.random() * 129);      // 0-128
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

wss.on('connection', (ws, req) => {
    const playerId = generatePlayerId();
    const playerIp = req.socket.remoteAddress;

    const newPlayer = {
        id: playerId,
        ip: playerIp,
        position: { x: 0, y: 0 }, // Start at center
        color: generateRandomColor(),
        stats: {
            honorPoints: 0,
            talentPoints: 0,
            utilityPoints: 0,
            streetCredits: 0,
        },
        backpacks: {
            armor: Array(10).fill(null),
            crafting: Array(10).fill(null),
            objects: Array(10).fill(null),
        },
        lastActivity: Date.now(),
    };

    players.set(playerId, newPlayer);
    ws.playerId = playerId; // Attach playerId to WebSocket connection

    console.log(`Player ${playerId} connected from ${playerIp}`);

    // Send initial game state to the new player
    ws.send(JSON.stringify({ type: 'init', player: newPlayer, allPlayers: Array.from(players.values()), worldItems }));

    // Broadcast new player to all other players
    wss.clients.forEach(client => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({ type: 'playerConnected', player: newPlayer }));
        }
    });

    ws.on('message', message => {
        newPlayer.lastActivity = Date.now(); // Update activity on any message

        let parsedMessage;
        try {
            parsedMessage = JSON.parse(message);
        } catch (error) {
            console.error(`Failed to parse message from ${playerId}:`, error);
            return;
        }

        const { type, payload } = parsedMessage;

        switch (type) {
            case 'move':
                if (payload && typeof payload.x === 'number' && typeof payload.y === 'number') {
                    newPlayer.position = { x: payload.x, y: payload.y };
                    wss.clients.forEach(client => {
                        if (client.readyState === WebSocket.OPEN) {
                            client.send(JSON.stringify({ type: 'playerMoved', playerId: playerId, position: newPlayer.position }));
                        }
                    });
                }
                break;
            case 'attack':
                if (payload && payload.targetId) {
                    const targetPlayer = players.get(payload.targetId);
                    if (targetPlayer) {
                        const distance = Math.sqrt(
                            Math.pow(newPlayer.position.x - targetPlayer.position.x, 2) +
                            Math.pow(newPlayer.position.y - targetPlayer.position.y, 2)
                        );
                        if (distance <= 100) {
                            // Simulate damage (no health system yet, just acknowledge attack)
                            console.log(`Player ${playerId} attacked ${payload.targetId}`);
                            newPlayer.stats.honorPoints += 10;
                            newPlayer.stats.streetCredits = calculateStreetCredits(newPlayer.stats);
                            wss.clients.forEach(client => {
                                if (client.readyState === WebSocket.OPEN) {
                                    client.send(JSON.stringify({ type: 'playerAttacked', attackerId: playerId, targetId: payload.targetId, honorPoints: newPlayer.stats.honorPoints, streetCredits: newPlayer.stats.streetCredits }));
                                }
                            });
                        } else {
                            ws.send(JSON.stringify({ type: 'error', message: 'Target out of range' }));
                        }
                    }
                }
                break;
            case 'pickup':
                if (payload && payload.itemId) {
                    const itemIndex = worldItems.findIndex(item => item.id === payload.itemId);
                    if (itemIndex !== -1) {
                        const item = worldItems[itemIndex];
                        let backpackType;
                        if (item.type === 'weapon' || item.type === 'armor') {
                            backpackType = 'armor';
                        } else if (item.type === 'material') {
                            backpackType = 'crafting';
                        } else {
                            backpackType = 'objects';
                        }

                        const backpack = newPlayer.backpacks[backpackType];
                        const emptySlotIndex = backpack.indexOf(null);

                        if (emptySlotIndex !== -1) {
                            backpack[emptySlotIndex] = item;
                            worldItems.splice(itemIndex, 1);
                            newPlayer.stats.streetCredits = calculateStreetCredits(newPlayer.stats); // Recalculate if pickup affects stats
                            wss.clients.forEach(client => {
                                if (client.readyState === WebSocket.OPEN) {
                                    client.send(JSON.stringify({ type: 'itemPickedUp', playerId: playerId, item: item, backpackType: backpackType, slotIndex: emptySlotIndex, worldItems: worldItems }));
                                }
                            });
                        } else {
                            ws.send(JSON.stringify({ type: 'error', message: `No space in ${backpackType} backpack` }));
                        }
                    } else {
                        ws.send(JSON.stringify({ type: 'error', message: 'Item not found in world' }));
                    }
                }
                break;
            case 'chat':
                if (payload && payload.message) {
                    wss.clients.forEach(client => {
                        if (client.readyState === WebSocket.OPEN) {
                            client.send(JSON.stringify({ type: 'chatMessage', playerId: playerId, message: payload.message }));
                        }
                    });
                }
                break;
            case 'use':
                if (payload && typeof payload.slotIndex === 'number' && payload.backpackType) {
                    const backpack = newPlayer.backpacks[payload.backpackType];
                    if (backpack && backpack[payload.slotIndex]) {
                        const item = backpack[payload.slotIndex];
                        // Simulate item usage
                        console.log(`Player ${playerId} used ${item.name} from ${payload.backpackType} slot ${payload.slotIndex}`);
                        // For now, just remove the item and award utility points
                        backpack[payload.slotIndex] = null;
                        newPlayer.stats.utilityPoints += 5;
                        newPlayer.stats.streetCredits = calculateStreetCredits(newPlayer.stats);
                        wss.clients.forEach(client => {
                            if (client.readyState === WebSocket.OPEN) {
                                client.send(JSON.stringify({ type: 'itemUsed', playerId: playerId, item: item, backpackType: payload.backpackType, slotIndex: payload.slotIndex, utilityPoints: newPlayer.stats.utilityPoints, streetCredits: newPlayer.stats.streetCredits }));
                            }
                        });
                    } else {
                        ws.send(JSON.stringify({ type: 'error', message: 'Invalid backpack or slot' }));
                    }
                }
                break;
            default:
                ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
                break;
        }
    });

    ws.on('close', () => {
        players.delete(playerId);
        console.log(`Player ${playerId} disconnected`);
        // Broadcast player disconnected to all other players
        wss.clients.forEach(client => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify({ type: 'playerDisconnected', playerId: playerId }));
            }
        });
    });

    ws.on('error', error => {
        console.error(`WebSocket error for player ${playerId}:`, error);
    });
});

// Start the server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});

// Placeholder for world items (will be populated later)
worldItems.push(
    { id: 'item1', name: 'Sword', description: 'A sharp blade', type: 'weapon', icon: '⚔️', position: { x: 50, y: 50 } },
    { id: 'item2', name: 'Wood', description: 'Basic crafting material', type: 'material', icon: '🪵', position: { x: -50, y: -50 } },
    { id: 'item3', name: 'Health Potion', description: 'Restores health', type: 'consumable', icon: '🧪', position: { x: 10, y: -20 } }
);

// Idle player removal (will be implemented in the next phase)
setInterval(() => {
    const now = Date.now();
    players.forEach((player, playerId) => {
        if (now - player.lastActivity > 10 * 60 * 1000) { // 10 minutes
            // Find the WebSocket connection for this player and close it
            wss.clients.forEach(client => {
                if (client.playerId === playerId && client.readyState === WebSocket.OPEN) {
                    client.close(1000, 'Idle timeout');
                }
            });
            players.delete(playerId);
            console.log(`Player ${playerId} removed due to idle timeout.`);
            // Broadcast player removed to all other players
            wss.clients.forEach(client => {
                if (client.readyState === WebSocket.OPEN) {
                    client.send(JSON.stringify({ type: 'playerDisconnected', playerId: playerId }));
                }
            });
        }
    });
}, 30 * 1000); // Check every 30 seconds
