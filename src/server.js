const { createApp } = require("./app");

const PORT = process.env.PORT || 3000;
createApp().listen(PORT, () => console.log(`Čtenářský list backend běží na http://localhost:${PORT}`));
