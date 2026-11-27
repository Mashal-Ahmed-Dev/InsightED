const request = require("supertest");
const app = require("../server"); // your Express app
const User = require("../models/User");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const token = jwt.sign({ id: "1", role: "master" }, process.env.JWT_SECRET);

beforeAll(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe("User Routes", () => {
  let userId;

  test("POST /api/users creates user", async () => {
    const res = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Test User",
        username: "test@example.com",
        password: "Password1!",
        role: "teacher",
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.user.username).toBe("test@example.com");
    userId = res.body.user.userId;
  });

  test("GET /api/users lists users", async () => {
    const res = await request(app)
      .get("/api/users?page=1&limit=5")
      .set("Authorization", `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  test("PUT /api/users/:id updates user", async () => {
    const res = await request(app)
      .put(`/api/users/${userId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated User" });
    expect(res.statusCode).toBe(200);
    expect(res.body.user.name).toBe("Updated User");
  });

  test("GET /api/users/check-unique works", async () => {
    const res = await request(app)
      .get(`/api/users/check-unique?field=username&value=test@example.com`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.isUnique).toBe(false);
  });

  test("DELETE /api/users/:id deletes user", async () => {
    const res = await request(app)
      .delete(`/api/users/${userId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("User deleted successfully");
  });
});
