import Player from './Player.mjs';
import Collectible from './Collectible.mjs';

const socket = io();
const canvas = document.getElementById('game-window');
const context = canvas.getContext('2d');

// Game state
let myPlayer = null;
let players = {};
let collectibles = {};

// Movement keys state
const keys = {
  ArrowUp: false,
  ArrowDown: false,
  ArrowLeft: false,
  ArrowRight: false,
  w: false,
  a: false,
  s: false,
  d: false
};

// Handle key down
document.addEventListener('keydown', (e) => {
  const key = e.key === ' ' ? 'Space' : e.key;
  if (key in keys) {
    keys[key] = true;
    e.preventDefault();
  }
  
  // Map arrow keys and WASD to direction
  let moved = false;
  let direction = '';
  let amount = 5;
  
  if (keys['ArrowUp'] || keys['w'] || keys['W']) {
    direction = 'up';
    moved = true;
  } else if (keys['ArrowDown'] || keys['s'] || keys['S']) {
    direction = 'down';
    moved = true;
  } else if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
    direction = 'left';
    moved = true;
  } else if (keys['ArrowRight'] || keys['d'] || keys['D']) {
    direction = 'right';
    moved = true;
  }
});

// Handle key up
document.addEventListener('keyup', (e) => {
  const key = e.key === ' ' ? 'Space' : e.key;
  if (key in keys) {
    keys[key] = false;
  }
});

// Initialize game when receiving initial state
socket.on('init', (data) => {
  players = data.players;
  collectibles = data.collectibles;
  
  // Create a Player object for the current player
  if (players[socket.id]) {
    const playerData = players[socket.id];
    myPlayer = new Player({
      x: playerData.x,
      y: playerData.y,
      score: playerData.score,
      id: playerData.id
    });
  }
});

// Handle new player joining
socket.on('playerJoined', (player) => {
  players[player.id] = player;
});

// Handle player movement
socket.on('playerMoved', (data) => {
  if (players[data.id]) {
    players[data.id].x = data.x;
    players[data.id].y = data.y;
  }
});

// Handle collectible collection
socket.on('collectibleCollected', (data) => {
  if (players[data.playerId]) {
    players[data.playerId].score = data.score;
  }
  collectibles = data.collectibles;
});

// Handle player disconnection
socket.on('playerDisconnected', (playerId) => {
  delete players[playerId];
});

// Game loop
function gameLoop() {
  // Handle player movement
  let moved = false;
  let direction = '';
  
  if (keys['ArrowUp'] || keys['w'] || keys['W']) {
    direction = 'up';
    moved = true;
  } else if (keys['ArrowDown'] || keys['s'] || keys['S']) {
    direction = 'down';
    moved = true;
  } else if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
    direction = 'left';
    moved = true;
  } else if (keys['ArrowRight'] || keys['d'] || keys['D']) {
    direction = 'right';
    moved = true;
  }
  
  if (moved && myPlayer) {
    const oldX = myPlayer.x;
    const oldY = myPlayer.y;
    
    myPlayer.movePlayer(direction, 5);
    
    // Keep player in bounds
    myPlayer.x = Math.max(0, Math.min(canvas.width - 15, myPlayer.x));
    myPlayer.y = Math.max(0, Math.min(canvas.height - 15, myPlayer.y));
    
    // Send movement to server if position changed
    if (myPlayer.x !== oldX || myPlayer.y !== oldY) {
      socket.emit('movePlayer', {
        x: myPlayer.x,
        y: myPlayer.y
      });
      players[socket.id] = {
        id: socket.id,
        x: myPlayer.x,
        y: myPlayer.y,
        score: myPlayer.score
      };
    }
    
    // Check collision with collectibles
    for (const collectibleId in collectibles) {
      const collectible = collectibles[collectibleId];
      if (myPlayer.collision(collectible)) {
        myPlayer.score += collectible.value;
        socket.emit('scoring', {
          score: myPlayer.score,
          collectibleId: collectibleId
        });
      }
    }
  }
  
  // Clear canvas
  context.clearRect(0, 0, canvas.width, canvas.height);
  
  // Draw all players
  context.fillStyle = '#000';
  for (const playerId in players) {
    const player = players[playerId];
    const isMyPlayer = playerId === socket.id;
    context.fillStyle = isMyPlayer ? '#0f0' : '#00f';
    context.fillRect(player.x, player.y, 15, 15);
    
    // Draw player label
    context.fillStyle = '#000';
    context.font = '10px Arial';
    context.fillText(Math.round(player.score), player.x + 5, player.y - 5);
  }
  
  // Draw collectibles
  context.fillStyle = '#f00';
  for (const collectibleId in collectibles) {
    const collectible = collectibles[collectibleId];
    context.fillRect(collectible.x, collectible.y, 10, 10);
  }
  
  requestAnimationFrame(gameLoop);
}

// Start the game loop
gameLoop();

