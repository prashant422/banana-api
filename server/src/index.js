import { config } from './config.js';
import { createApp } from './app.js';

const { app } = await createApp();

app.listen(config.port, () => {
  console.log(`🔱 Shiva Cosmic Banana Server running on http://localhost:${config.port}`);
});
