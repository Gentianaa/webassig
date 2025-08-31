const { MongoClient } = require("mongodb");
require("dotenv").config();

async function run() {
  try {
    const client = new MongoClient(process.env.MONGO_URI);
    await client.connect();
    console.log("✅ Connected to MongoDB using native driver!");
    await client.close();
  } catch (err) {
    console.error("❌ Connection failed with native driver:");
    console.error(err);
  }
}

run();
