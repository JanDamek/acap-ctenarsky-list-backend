const { createApp } = require("./app");
const { createDaos } = require("./dao");

const PORT = process.env.PORT || 3000;
const daos = createDaos(process.env);
createApp({ daos }).listen(PORT, () => console.log(`Reader list backend running on http://localhost:${PORT} (storage: ${process.env.STORAGE || "fs"})`));
