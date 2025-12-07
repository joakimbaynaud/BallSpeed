require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors({
  origin: "http://localhost:5173"
}));

app.use(express.json());

app.get("/test", (req, res) => {
  res.json({ message: "Backend connecté " });
});

const PORT = 4000;
app.listen(PORT, () => {
  console.log("Backend démarré sur http://localhost:4000");
});
