
const WebSocket = require("ws");

const ws = new WebSocket("ws://localhost:3000");

ws.onopen = () => {
  console.log("Connected to WebSocket server");

  // Test move message
  setTimeout(() => {
    ws.send(JSON.stringify({ type: "move", payload: { x: 10, y: 20 } }));
  }, 1000);

  // Test chat message
  setTimeout(() => {
    ws.send(JSON.stringify({ type: "chat", payload: { message: "Hello, Neocom!" } }));
  }, 2000);

  // Test pickup message (assuming item1 exists in worldItems)
  setTimeout(() => {
    ws.send(JSON.stringify({ type: "pickup", payload: { itemId: "item1" } }));
  }, 3000);

  // Test use message (assuming item1 was picked up into armor backpack slot 0)
  setTimeout(() => {
    ws.send(JSON.stringify({ type: "use", payload: { slotIndex: 0, backpackType: "armor" } }));
  }, 4000);

  // Test attack message (this will likely fail without another player, but we can see the server response)
  setTimeout(() => {
    ws.send(JSON.stringify({ type: "attack", payload: { targetId: "nonExistentPlayer" } }));
  }, 5000);
};

ws.onmessage = (event) => {
  console.log("Received:", JSON.parse(event.data));
};

ws.onclose = () => {
  console.log("Disconnected from WebSocket server");
};

ws.onerror = (error) => {
  console.error("WebSocket error:", error);
};
