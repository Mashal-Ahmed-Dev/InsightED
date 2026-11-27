/**
 * Migration Script: Drop Old Attendance Index
 * 
 * This script drops the old unique index (courseId + date) and creates
 * the new one (courseId + date + startTime + classType) to allow
 * multiple attendance sessions per day.
 * 
 * Run this script once: node scripts/migrate-attendance-index.js
 */

const mongoose = require("mongoose");
require("dotenv").config();

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/insighted3";

async function migrate() {
    try {
        console.log("Connecting to MongoDB...");
        await mongoose.connect(MONGODB_URI);
        console.log("Connected!");

        const db = mongoose.connection.db;
        const collection = db.collection("attendances");

        // List current indexes
        console.log("\nCurrent indexes:");
        const indexes = await collection.indexes();
        indexes.forEach((idx) => {
            console.log(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
        });

        // Check if old index exists
        const oldIndexExists = indexes.some(
            (idx) => idx.name === "courseId_1_date_1"
        );

        if (oldIndexExists) {
            console.log("\nDropping old index: courseId_1_date_1...");
            await collection.dropIndex("courseId_1_date_1");
            console.log("Old index dropped successfully!");
        } else {
            console.log("\nOld index (courseId_1_date_1) not found. Skipping drop.");
        }

        // Check if new index exists
        const newIndexName = "courseId_1_date_1_startTime_1_classType_1";
        const newIndexExists = indexes.some((idx) => idx.name === newIndexName);

        if (!newIndexExists) {
            console.log("\nCreating new index: courseId + date + startTime + classType...");
            await collection.createIndex(
                { courseId: 1, date: 1, startTime: 1, classType: 1 },
                { unique: true, name: newIndexName }
            );
            console.log("New index created successfully!");
        } else {
            console.log("\nNew index already exists. Skipping creation.");
        }

        // List final indexes
        console.log("\nFinal indexes:");
        const finalIndexes = await collection.indexes();
        finalIndexes.forEach((idx) => {
            console.log(`  - ${idx.name}: ${JSON.stringify(idx.key)}`);
        });

        console.log("\n✅ Migration completed successfully!");
    } catch (error) {
        console.error("\n❌ Migration failed:", error.message);
    } finally {
        await mongoose.disconnect();
        console.log("\nDisconnected from MongoDB.");
    }
}

migrate();
