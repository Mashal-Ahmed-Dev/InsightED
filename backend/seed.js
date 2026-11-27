require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const connectDB = require("./config/db");

connectDB();

async function seed() {
    try {
        const hash = await bcrypt.hash("Admin123!", 10);

        // const user = new User({
        //     name: "System Master Admin",    // Full name
        //     userId: "MA-001",               // Unique ID for Master Admin
        //     username: "masteradmin",        // Login username (email or ID)
        //     passwordHash: hash,
        //     role: "master",
        //     isActive: true // initial admin is active
        // });
        const user = new User({
            name: "Master Admin",    // Full name
            userId: "34202-7513824-6",               // Unique ID for Master Admin
            username: "mashalnaeemashraf@gmail.com",        // Login username (email or ID)
            passwordHash: hash,
            role: "master",
            isActive: true // initial admin is active
        });

        await user.save();
        console.log("✅ Master Admin Created");
    } catch (error) {
        console.error("❌ Error seeding user:", error.message);
    } finally {
        process.exit();
    }
}

seed();
