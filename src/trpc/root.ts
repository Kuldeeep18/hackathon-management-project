import { createTRPCRouter } from "@/trpc";

// Hackathon router:
import { hackathonRouter } from "./routers/hackathon.router";
import { participationRouter } from "./routers/participation.router";
import { registrationRouter } from "./routers/registration.router";

export const appRouter = createTRPCRouter({
  hackathon: hackathonRouter,
  participation: participationRouter,
  registration: registrationRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;
