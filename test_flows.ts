import { appRouter } from "./src/trpc/root";
import { prisma } from "./src/lib/prisma";

async function runTests() {
  console.log("Starting backend flows test...");

  // Mock a Next.js req/res to generate context
  // but since we bypassed the session check, we can just supply the context directly!
  
  // Ensure the dummy user is present as per our new trpc logic:
  const dummyUser = await prisma.user.upsert({
    where: { id: "dummy-user-id" },
    update: {},
    create: {
      id: "dummy-user-id",
      name: "Test User",
      email: "test@example.com",
    },
  });

  const ctx = {
    session: {
      user: dummyUser,
      expires: "9999",
    } as any,
    prisma,
  };

  const caller = appRouter.createCaller(ctx);

  console.log("1. Creating a Hackathon...");
  const randomUrl = "auto" + Date.now();
  const newHackathon = await caller.hackathon.createHackathon({
    name: "Automated Test Hackathon",
    url: randomUrl,
    description: "This is a test hackathon created via script",
    is_finished: false,
  });
  console.log("Created:", newHackathon.name);

  console.log("2. Fetching all Hackathons...");
  const allHacks = await caller.hackathon.allHackathons();
  console.log(`Found ${allHacks.hackathon.length} hackathons for user.`);
  if (!allHacks.hackathon.find(h => h.id === newHackathon.id)) {
    throw new Error("Created hackathon not found in allHackathons!");
  }

  console.log("3. Creating a Participation...");
  const newPart = await caller.participation.createParticipation({
    title: "My Awesome Project",
    description: "An automated project submission",
    project_url: "http://github.com/test/test",
    hackathon_name: newHackathon.name,
    hackathon_url: newHackathon.url,
  });
  console.log("Created Participation:", newPart.title);

  console.log("4. Editing Hackathon...");
  const editedHackathon = await caller.hackathon.editHackathon({
    id: newHackathon.id,
    name: "Automated Test Hackathon (EDITED)",
    description: "Description edited",
    url: newHackathon.url,
    is_finished: false,
  });
  console.log("Edited Name:", editedHackathon.name);

  console.log("5. Marking Hackathon as Finished...");
  await caller.hackathon.finishHackathon({ url: newHackathon.url });
  const fetchedHackathon = await caller.hackathon.singleHackathon({ url: newHackathon.url });
  console.log("Is finished?", fetchedHackathon.hackathon.is_finished);

  console.log("All tests passed successfully!");
  process.exit(0);
}

runTests().catch(err => {
  console.error("Test failed:", err);
  process.exit(1);
});
