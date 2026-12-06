const express = require('express');
const cors = require('cors');
const app = express();
const epwRoutes = require('./routes/epw');

const allowedOrigins = ['https://indianclimateanalysis.netlify.app'];

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));
app.use(express.json());
app.use('/api/epw', epwRoutes);

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Server is listening on port ${port}`));
}

module.exports = app;
