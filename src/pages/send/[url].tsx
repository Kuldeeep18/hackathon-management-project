import { useState, useEffect } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { api } from "@/trpc/api";
import Loading from "@/components/loading";
import SendProject from "@/components/sendProject";
import { Link, Alert } from "@/ui";
import { ButtonStyles } from "@/ui/button";
import { inputStyles } from "@/ui/input";

interface Member {
  name: string;
  email: string;
  mobile: string;
  linkedin: string;
}

const Send = () => {
  const router = useRouter();
  const { url } = router.query;

  const [registrationId, setRegistrationId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState("");
  const [members, setMembers] = useState<Member[]>([
    { name: "", email: "", mobile: "", linkedin: "" }
  ]);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Read local storage on mount/url change to see if they already started/paid a registration
  useEffect(() => {
    if (url) {
      const storedId = localStorage.getItem(`reg_id_${url}`);
      const paidIndicator = localStorage.getItem(`reg_paid_${url}`);
      if (paidIndicator) {
        setRegistrationId(paidIndicator);
      } else if (storedId) {
        setRegistrationId(storedId);
      }
    }
  }, [url]);

  // Load Hackathon details
  const { data: hackathonData, isLoading: hackathonLoading, error: hackathonError } =
    api.hackathon.singleHackathon.useQuery(
      { url: url as string },
      { enabled: !!url }
    );

  // Load Registration status if we have a registrationId
  const { data: regData, isLoading: regLoading, refetch: refetchReg } =
    api.registration.checkStatus.useQuery(
      { registrationId: registrationId as string },
      { enabled: !!registrationId }
    );

  // Check if project is submitted for this registration
  const { data: submissionData, isLoading: submissionLoading } =
    api.registration.checkSubmitted.useQuery(
      { registrationId: registrationId as string },
      { enabled: !!registrationId && regData?.status === "PAID" }
    );

  const registerMutation = api.registration.registerTeam.useMutation();

  const handleAddMember = () => {
    if (members.length >= 5) return;
    setMembers([...members, { name: "", email: "", mobile: "", linkedin: "" }]);
  };

  const handleRemoveMember = (index: number) => {
    if (members.length <= 1) return;
    const newMembers = [...members];
    newMembers.splice(index, 1);
    setMembers(newMembers);
  };

  const handleMemberChange = (index: number, field: keyof Member, value: string) => {
    const newMembers = [...members];
    newMembers[index]![field] = value;
    setMembers(newMembers);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);

    if (!teamName.trim()) {
      setFormError("Team Name is required");
      setSubmitting(false);
      return;
    }

    // Validation
    for (let i = 0; i < members.length; i++) {
      const m = members[i]!;
      if (!m.name.trim() || !m.email.trim() || !m.mobile.trim() || !m.linkedin.trim()) {
        setFormError(`Please fill all details for Member ${i + 1}`);
        setSubmitting(false);
        return;
      }
      // Simple email validation regex
      if (!/\S+@\S+\.\S+/.test(m.email)) {
        setFormError(`Member ${i + 1} email is invalid`);
        setSubmitting(false);
        return;
      }
      // Simple URL validation
      if (!m.linkedin.startsWith("http://") && !m.linkedin.startsWith("https://")) {
        setFormError(`Member ${i + 1} LinkedIn URL must start with http:// or https://`);
        setSubmitting(false);
        return;
      }
    }

    try {
      const response = await registerMutation.mutateAsync({
        hackathonUrl: url as string,
        teamName,
        members,
      });

      // Save registrationId in local storage and state
      localStorage.setItem(`reg_id_${url}`, response.registrationId);
      setRegistrationId(response.registrationId);

      // Redirect to payment page
      router.push(`/payment/${response.registrationId}`);
    } catch (err: any) {
      setFormError(err.message || "An error occurred during registration");
      setSubmitting(false);
    }
  };

  if (hackathonLoading || (registrationId && regLoading)) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loading />
      </div>
    );
  }

  if (hackathonError || !hackathonData || !hackathonData.hackathon) {
    return (
      <div className="flex h-screen flex-col items-center justify-center space-y-4">
        <h1 className="text-2xl font-semibold text-white">Hackathon Not Found</h1>
        <p className="text-gray-400">The hackathon you are looking for does not exist or has been deleted.</p>
        <Link href="/app" className={ButtonStyles}>
          Go to dashboard
        </Link>
      </div>
    );
  }

  const hackathon = hackathonData.hackathon;

  // View logic:
  // 1. Not registered or registration status is PENDING => Show Team Registration Form
  // 2. Registration status is PAID => Show project submission flow (SendProject or Success Screen)
  const isPaid = regData?.status === "PAID";

  if (!registrationId || !isPaid) {
    return (
      <>
        <Head>
          <title>Register for {hackathon.name} - Project Hackathon</title>
        </Head>
        <div className="mx-auto min-h-screen py-12 flex flex-col items-center justify-center bg-[#09090b] text-white px-4">
          <div className="w-full max-w-2xl bg-[#121214] border border-neutral-850 rounded-2xl p-6 md:p-8 shadow-2xl relative">
            <div className="border-b border-neutral-800 pb-5 mb-6">
              <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
                Team Registration
              </h1>
              <p className="text-neutral-400 text-sm mt-1">
                Register your team (at most 5 members) for <span className="font-semibold text-white">{hackathon.name}</span>
              </p>
              {hackathon.description && (
                <p className="text-xs text-neutral-500 mt-2 italic bg-neutral-900 p-2.5 rounded-lg border border-neutral-800/80">
                  {hackathon.description}
                </p>
              )}
            </div>

            {/* If they have a pending registration, prompt them to pay */}
            {registrationId && regData?.status === "PENDING" && (
              <div className="mb-6 p-4 rounded-xl border border-yellow-500/20 bg-yellow-500/5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-yellow-500">Pending Payment Found</h3>
                  <p className="text-xs text-neutral-400 mt-0.5">You have already filled details for team "{regData.teamName}".</p>
                </div>
                <button
                  onClick={() => router.push(`/payment/${registrationId}`)}
                  className="px-4 py-2 bg-yellow-500 text-neutral-950 font-medium text-xs rounded-lg hover:bg-yellow-450 transition"
                >
                  Pay Now
                </button>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-6">
              {/* Team Name */}
              <div>
                <label className="block text-sm font-semibold text-neutral-300 mb-1.5" htmlFor="teamName">
                  Team Name
                </label>
                <input
                  id="teamName"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. Code Hackers"
                  className={inputStyles}
                  required
                />
              </div>

              {/* Members */}
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                  <h3 className="text-md font-semibold text-indigo-400">Team Members ({members.length}/5)</h3>
                  {members.length < 5 && (
                    <button
                      type="button"
                      onClick={handleAddMember}
                      className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
                    >
                      <span>+ Add Member</span>
                    </button>
                  )}
                </div>

                {members.map((member, index) => (
                  <div key={index} className="bg-neutral-900/40 border border-neutral-850 rounded-xl p-4 space-y-4 relative">
                    {members.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(index)}
                        className="absolute top-3 right-3 text-neutral-500 hover:text-red-400 text-xs transition"
                      >
                        Remove
                      </button>
                    )}
                    <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                      Member {index + 1} {index === 0 && <span className="text-[10px] text-indigo-400 font-normal lowercase">(Leader)</span>}
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-neutral-400 mb-1" htmlFor={`name-${index}`}>
                          Full Name
                        </label>
                        <input
                          id={`name-${index}`}
                          value={member.name}
                          onChange={(e) => handleMemberChange(index, "name", e.target.value)}
                          placeholder="Name"
                          className={inputStyles}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-400 mb-1" htmlFor={`email-${index}`}>
                          Email Address
                        </label>
                        <input
                          id={`email-${index}`}
                          type="email"
                          value={member.email}
                          onChange={(e) => handleMemberChange(index, "email", e.target.value)}
                          placeholder="email@example.com"
                          className={inputStyles}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-400 mb-1" htmlFor={`mobile-${index}`}>
                          Mobile Number
                        </label>
                        <input
                          id={`mobile-${index}`}
                          type="tel"
                          value={member.mobile}
                          onChange={(e) => handleMemberChange(index, "mobile", e.target.value)}
                          placeholder="Phone number"
                          className={inputStyles}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-400 mb-1" htmlFor={`linkedin-${index}`}>
                          LinkedIn URL
                        </label>
                        <input
                          id={`linkedin-${index}`}
                          value={member.linkedin}
                          onChange={(e) => handleMemberChange(index, "linkedin", e.target.value)}
                          placeholder="https://linkedin.com/in/username"
                          className={inputStyles}
                          required
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {formError && <Alert>{formError}</Alert>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-indigo-600 py-3.5 rounded-xl font-semibold text-sm hover:bg-indigo-500 disabled:opacity-50 transition active:scale-[0.98] shadow-lg shadow-indigo-500/10"
              >
                {submitting ? "Processing..." : "Proceed to Payment Gateway"}
              </button>
            </form>
          </div>
        </div>
      </>
    );
  }

  // 2. Paid registration => check submission status
  if (submissionLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loading />
      </div>
    );
  }

  const hasSubmitted = submissionData?.hasSubmitted;

  return (
    <>
      <Head>
        <title>Send project: {hackathon.name} - Project Hackathon</title>
      </Head>
      <div className="mx-auto flex min-h-screen flex-col items-center justify-center bg-[#09090b] text-white px-4">
        {!hasSubmitted ? (
          <div className="flex flex-col space-y-4">
            {/* Show nice team confirmation bar */}
            <div className="bg-indigo-950/20 border border-indigo-500/20 rounded-xl px-5 py-3 text-xs flex justify-between items-center max-w-120 w-full mb-2">
              <span className="text-neutral-300">Registered Team: <strong className="text-indigo-400">{regData.teamName}</strong></span>
              <span className="text-emerald-500 font-bold bg-emerald-500/10 px-2.5 py-0.5 rounded-full uppercase text-[10px]">Paid</span>
            </div>
            <SendProject
              id={hackathon.id}
              url={hackathon.url}
              name={hackathon.name}
              description={hackathon.description || undefined}
              is_finished={hackathon.is_finished}
              registrationId={registrationId}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center bg-[#121214] border border-neutral-850 p-8 rounded-2xl max-w-md text-center shadow-2xl">
            <div className="h-16 w-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 mb-4 mx-auto">
              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h1 className="mb-2 text-2xl font-semibold">
              Project Already Submitted!
            </h1>
            <p className="mb-6 text-sm text-gray-400">
              Your project "{submissionData.participation?.title}" has been successfully submitted for team "{regData.teamName}".
            </p>
            <Link href="/app" className={`${ButtonStyles} w-full py-3 rounded-xl`}>
              Go to Dashboard
            </Link>
          </div>
        )}
      </div>
    </>
  );
};

export default Send;
