import { createApp } from './app.js';
import { connectMongo } from './db/mongoose.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
async function main() {
    await connectMongo();
    const app = createApp();
    app.listen(env.port, () => {
        logger.info(`OEM API listening on port ${env.port}`);
    });
}
main().catch(err => {
    logger.fatal({ err }, 'Failed to start server');
    process.exit(1);
});
