import fastifyHash from "fastify-bcrypt";
import { authHandler } from "../hooks/user.js";
import fastifyMultipart from "@fastify/multipart";
import {pipeline} from "node:stream/promises"; 
import fs from "node:fs";
const createUserSchema = {
  body: {
    type: "object",
    required: ["name", "email", "password"],
    properties: {
      name: { type: "string" },
      email: { type: "string", format: "email" },
      password: { type: "string", minLength: 6 },
    },
  },
  response: {
    201: {
      type: "object",
      properties: {
        id: { type: "string" },
        message: { type: "string" },
      },
    },
  },
};
async function userRouter(fastify, opts) {
  const userCollection = fastify.mongo.db.collection("users");
  fastify.register(fastifyMultipart, {
    limits: {
      fieldNameSize: 100, // Max field name size in bytes
      fieldSize: 100, // Max field value size in bytes
      fields: 10, // Max number of non-file fields
      fileSize: 1000000, // For multipart forms, the max file size in bytes
      files: 1, // Max number of file fields
      headerPairs: 2000, // Max number of header key=>value pairs
      parts: 1000, // For multipart forms, the max number of parts (fields + files)
    },
  });

  fastify.register(fastifyHash, {
    saltWorkFactor: 12,
  });
  fastify.post(
    "/users",
    {
      schema: createUserSchema,
    },
    async (request, reply) => {
      const { name, email, password } = request.body;
      const hashedPassword = await fastify.bcrypt.hash(password);
      const existingUser = await userCollection.findOne({ email });
      if (existingUser) {
        reply.code(400);
        return { message: "Email already in use", result: existingUser };
      }
      const result = await userCollection.insertOne({
        name,
        email,
        password: hashedPassword,
      });
      fastify.log.info(`User created with ID: ${result.insertedId}`, result);
      reply.code(201);
      return {
        message: "User created successfully!",
        id: result.insertedId,
        result: result,
      };
    },
  );

  fastify.get("/users", { preHandler: authHandler }, async (request, reply) => {
    const users = await userCollection.find({}).toArray();
    return users;
  });
  fastify.get("/users/:id", async (request, reply) => {
    const id = new fastify.mongo.ObjectId(request.params.id);
    if (!fastify.mongo.ObjectId.isValid(id)) {
      return reply.code(400).send({
        message: "Invalid ObjectId",
        received: id,
      });
    }
    const user = await userCollection.findOne({
      _id: id,
    });
    if (!user) {
      reply.code(404);
      return { message: "User not found" };
    }
    return user;
  });
  fastify.get("/users/search", async (request, reply) => {
    const { q } = request.query;

    if (!q) {
      return reply.code(400).send({
        message: "Search query required",
      });
    }

    const user = await userCollection.findOne({
      name: {
        $regex: q,
        $options: "i",
      },
    });

    if (!user) {
      return reply.code(404).send({
        message: "User not found",
      });
    }

    return user;
  });

  fastify.post("/users/upload", async (request, reply) => {
    const data = await request.file();
    await pipeline(
      data.file,
      fs.createWriteStream(`uploads/${data.filename}`)
    );
    return {
      message: "File uploaded successfully",
      filename: data.filename,
    };
  });
}
export default userRouter;
