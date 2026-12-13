require("dotenv").config({
  path: require("path").join(__dirname, "..", ".env"),
});
const mongoose = require("mongoose");
const config = require("../utils/config");
const User = require("../models/user");
const Board = require("../models/board");

(async () => {
  await mongoose.connect(config.MONGODB_URI);
  const user = await User.findOne().sort({ createdAt: 1 });
  if (!user) throw new Error("register a user first");

  const res = await Board.updateMany(
    { owner: { $exists: false } },
    { $set: { owner: user._id, members: [] } },
  );
  console.log(`updated ${res.modifiedCount} board(s) -> ${user.email}`);
  await mongoose.disconnect();
})();
