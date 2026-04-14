class Player {
  constructor({x, y, score, id}) {
    this.x = x;
    this.y = y;
    this.score = score || 0;
    this.id = id;
  }

  movePlayer(dir, speed) {
    switch(dir) {
      case 'up':
        this.y -= speed;
        break;
      case 'down':
        this.y += speed;
        break;
      case 'left':
        this.x -= speed;
        break;
      case 'right':
        this.x += speed;
        break;
    }
  }

  collision(item) {
    // Simple square collision detection
    // Assuming player and collectible are squares
    const playerSize = 15; // pixels
    const itemSize = 10; // pixels
    
    return (
      this.x < item.x + itemSize &&
      this.x + playerSize > item.x &&
      this.y < item.y + itemSize &&
      this.y + playerSize > item.y
    );
  }

  calculateRank(arr) {
    // Sort players by score in descending order (create a copy to avoid mutating input)
    const sorted = [...arr].sort((a, b) => b.score - a.score);
    
    // Find this player's rank (1-indexed)
    let rank = 1;
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].id === this.id) {
        rank = i + 1;
        break;
      }
    }
    
    return `Rank: ${rank}/${arr.length}`;
  }
}

export default Player;
