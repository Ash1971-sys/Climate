const express = require('express');
const cors = require('cors');
const app = express();
const epwRoutes = require('./routes/epw');
const nimbusRoutes = require('./routes/nimbus');
const { checkGroq } = require('./nimbus/groq');

const allowedOrigins = ['https://indianclimateanalysis.netlify.app'];

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));
app.use(express.json());
app.use('/api/epw', epwRoutes);
app.use('/api/nimbus', nimbusRoutes);

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server is listening on port ${port}`);
    checkGroq().then(({ code, model, message }) => console.log(`Nimbus [${code}] ${message} Model: ${model}`));
  });
}

module.exports = app;
