
const mongoose = require("mongoose");

const ipcSchema = new mongoose.Schema({
  section: String,
  caseName: String,
  isBailable: Boolean,
});

module.exports = mongoose.model("IPC", ipcSchema);
