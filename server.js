require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const expect = require('chai');
const socket = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');

const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner.js');

const app = express();

// Security middleware
app.use(helmet());

// Set custom security headers
app.use((req, res, next) => {
  res.setHeader('X-Powered-By', 'PHP 7.4.3');
  res.setHeader('Surrogate-Control', 'no-store');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

app.use('/public', express.static(process.cwd() + '/public'));
app.use('/assets', express.static(process.cwd() + '/assets'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

//For FCC testing purposes and enables user to connect from outside the hosting platform
app.use(cors({origin: '*'})); 

// Index page (static HTML)
app.route('/')
  .get(function (req, res) {
    res.sendFile(process.cwd() + '/views/index.html');
  }); 

//For FCC testing purposes
fccTestingRoutes(app);
    
// 404 Not Found Middleware
app.use(function(req, res, next) {
  res.status(404)
    .type('text')
    .send('Not Found');
});

const portNum = process.env.PORT || 3000;

// Set up server and tests
const server = app.listen(portNum, () => {
  console.log(`Listening on port ${portNum}`);
  if (process.env.NODE_ENV==='test') {
    console.log('Running Tests...');
    setTimeout(function () {
      try {
        runner.run();
      } catch (error) {
        console.log('Tests are not valid:');
        console.error(error);
      }
    }, 1500);
  }
});

// Set up Socket.io
const io = socket(server);

// Game state
const players = {};
let collectibles = {};

// Helper function to create random collectible
function createCollectible() {
  const id = Date.now() + Math.random();
  return {
    id: id,
    x: Math.random() * 640,
    y: Math.random() * 480,
    value: 10
  };
}

// Initialize collectibles
collectibles[Object.keys(collectibles).length] = createCollectible();

io.on('connection', (socket) => {
  console.log('New player connected:', socket.id);
  
  // Create initial player
  const newPlayer = {
    id: socket.id,
    x: Math.random() * 640,
    y: Math.random() * 480,
    score: 0
  };
  
  players[socket.id] = newPlayer;
  
  // Send existing players and collectibles to new player
  socket.emit('init', {
    players: players,
    collectibles: collectibles
  });
  
  // Broadcast new player to all others
  socket.broadcast.emit('playerJoined', newPlayer);
  
  // Handle player movement
  socket.on('movePlayer', (data) => {
    if (players[socket.id]) {
      players[socket.id].x = data.x;
      players[socket.id].y = data.y;
      socket.broadcast.emit('playerMoved', {
        id: socket.id,
        x: data.x,
        y: data.y
      });
    }
  });
  
  // Handle score update
  socket.on('scoring', (data) => {
    if (players[socket.id]) {
      players[socket.id].score = data.score;
      // Remove the collected item and create a new one
      if (collectibles[data.collectibleId]) {
        delete collectibles[data.collectibleId];
      }
      collectibles[Object.keys(collectibles).length] = createCollectible();
      io.emit('collectibleCollected', {
        playerId: socket.id,
        score: data.score,
        collectibles: collectibles
      });
    }
  });
  
  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('Player disconnected:', socket.id);
    delete players[socket.id];
    socket.broadcast.emit('playerDisconnected', socket.id);
  });
});

module.exports = app; // For testing

