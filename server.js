import Fastify from "fastify";
import userRouter from "./src/routes/user.js";
import fastifyMongo from "@fastify/mongodb";

const fastify = Fastify({
  logger: true,
});

fastify.register(fastifyMongo, {
  forceClose: true,
  url: "mongodb://localhost:27017/fastifydb",
});

fastify.register(userRouter);

fastify.get("/", (request, reply) => {
  return { message: "Hello, Fastify!" };
});

fastify.get("/hello", async (request, reply) => {
  return { hello: "world" };
});

const start = async () => {
  try {
    await fastify.listen({ port: 3000 });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};
start();
