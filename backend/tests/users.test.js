const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../server"); // your Express app
const User = require("../models/User");
const bcrypt = require("bcryptjs");

beforeAll(async () => {
  const url = "mongodb://127.0.0.1/manageAccountsTest";
  await mongoose.connect(url, { useNewUrlParser: true, useUnifiedTopology: true });
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

describe("Manage Accounts API", () => {
  let masterToken;
  let userId;

  beforeAll(async () => {
    const hash = await bcrypt.hash("Admin123!", 10);
    const master = await User.create({ username: "masteradmin", passwordHash: hash, role: "master", isActive: true });
    
    const res = await request(app).post("/api/auth/login").send({ username: "masteradmin", password: "Admin123!" });
    masterToken = res.body.token; // or from cookie depending on your auth
  });

  test("Create user", async () => {
    const res = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${masterToken}`)
      .send({
        userId: "u001",
        name: "Test User",
        username: "test@example.com",
        password: "Password123!",
        role: "student",
        isActive: true
      });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty("_id");
    userId = res.body._id;
  });

  test("Search users with pagination", async () => {
    const res = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${masterToken}`)
      .query({ page: 1, limit: 10 });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  test("Update user", async () => {
    const res = await request(app)
      .put(`/api/users/${userId}`)
      .set("Authorization", `Bearer ${masterToken}`)
      .send({ name: "Updated Name" });
    expect(res.statusCode).toBe(200);
    expect(res.body.name).toBe("Updated Name");
  });

  test("Check uniqueness", async () => {
    const res = await request(app)
      .get("/api/users/check-unique")
      .set("Authorization", `Bearer ${masterToken}`)
      .query({ field: "username", value: "test@example.com", excludeId: userId });
    expect(res.statusCode).toBe(200);
    expect(res.body.unique).toBe(false);
  });

  test("Delete user", async () => {
    const res = await request(app)
      .delete(`/api/users/${userId}`)
      .set("Authorization", `Bearer ${masterToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/deleted/i);
  });
});
