import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "..";

export const registrationRouter = createTRPCRouter({
  // Register team (creates PENDING registration)
  registerTeam: publicProcedure
    .input(
      z.object({
        hackathonUrl: z.string(),
        teamName: z.string(),
        members: z.array(
          z.object({
            name: z.string().min(1, "Name is required"),
            email: z.string().email("Invalid email address"),
            mobile: z.string().min(1, "Mobile number is required"),
            linkedin: z.string().url("Invalid LinkedIn URL"),
          })
        ),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const registration = await ctx.prisma.registration.create({
        data: {
          hackathonUrl: input.hackathonUrl,
          teamName: input.teamName,
          status: "PENDING",
          members: {
            create: input.members.map((member) => ({
              name: member.name,
              email: member.email,
              mobile: member.mobile,
              linkedin: member.linkedin,
            })),
          },
        },
      });

      return { registrationId: registration.id };
    }),

  // Check payment status of registration
  checkStatus: publicProcedure
    .input(z.object({ registrationId: z.string() }))
    .query(async ({ ctx, input }) => {
      const registration = await ctx.prisma.registration.findUnique({
        where: { id: input.registrationId },
        include: { members: true },
      });

      if (!registration) {
        throw new Error("Registration not found");
      }

      return {
        status: registration.status,
        teamName: registration.teamName,
        members: registration.members,
        hackathonUrl: registration.hackathonUrl,
      };
    }),

  // Simulate payment success (mock payment gateway endpoint)
  simulatePaymentSuccess: publicProcedure
    .input(z.object({ registrationId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const registration = await ctx.prisma.registration.update({
        where: { id: input.registrationId },
        data: { status: "PAID" },
      });

      return { success: true, registrationId: registration.id };
    }),

  // Check if a project has already been submitted for this registration
  checkSubmitted: publicProcedure
    .input(z.object({ registrationId: z.string() }))
    .query(async ({ ctx, input }) => {
      const participation = await ctx.prisma.participation.findUnique({
        where: { registrationId: input.registrationId },
      });

      return { hasSubmitted: !!participation, participation };
    }),
});
