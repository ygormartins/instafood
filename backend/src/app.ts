import express from 'express';
import storeRoutes from './routes/stores.js';
import groupRoutes from './routes/groups.js';
import productRoutes from './routes/products.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

app.use(express.json());

app.use('/stores', storeRoutes);
app.use('/stores/:storeId/groups', groupRoutes);
app.use('/stores/:storeId/groups/:groupId/products', productRoutes);

app.use(errorHandler);

export default app;
