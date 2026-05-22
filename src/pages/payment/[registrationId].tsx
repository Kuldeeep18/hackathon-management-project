import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import { api } from "@/trpc/api";
import Loading from "@/components/loading";

export default function PaymentGateway() {
  const router = useRouter();
  const { registrationId } = router.query;

  const [paymentMethod, setPaymentMethod] = useState<"card" | "upi">("card");
  const [isProcessing, setIsProcessing] = useState(false);
  const [processStep, setProcessStep] = useState("");
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Card details state
  const [cardNumber, setCardNumber] = useState("4111 2222 3333 4444");
  const [expiry, setExpiry] = useState("12/28");
  const [cvv, setCvv] = useState("123");
  const [cardName, setCardName] = useState("");

  const { data: registration, isLoading, error } = api.registration.checkStatus.useQuery(
    { registrationId: registrationId as string },
    { enabled: !!registrationId }
  );

  const simulatePaymentMutation = api.registration.simulatePaymentSuccess.useMutation();

  useEffect(() => {
    if (registration && registration.status === "PAID") {
      setPaymentSuccess(true);
    }
  }, [registration]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#09090b] text-white">
        <Loading />
      </div>
    );
  }

  if (error || !registration) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-[#09090b] text-white p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-500/20 bg-red-950/10 p-6 text-center shadow-xl">
          <svg className="mx-auto h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h2 className="mt-4 text-xl font-semibold">Invalid Registration</h2>
          <p className="mt-2 text-sm text-neutral-400">We could not find the registration details. Please return and try again.</p>
          <button
            onClick={() => router.back()}
            className="mt-6 w-full rounded-xl bg-neutral-800 py-3 text-sm font-medium hover:bg-neutral-700 transition"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    const steps = [
      "Contacting secure servers...",
      "Verifying card credentials...",
      "Authorizing transaction amount...",
      "Updating registration status...",
    ];

    for (let i = 0; i < steps.length; i++) {
      setProcessStep(steps[i]!);
      await new Promise((resolve) => setTimeout(resolve, 800));
    }

    try {
      await simulatePaymentMutation.mutateAsync({ registrationId: registrationId as string });
      setPaymentSuccess(true);
      setIsProcessing(false);

      // Save payment success indicators to localStorage
      localStorage.setItem(`reg_paid_${registration.hackathonUrl}`, registrationId as string);

      // Wait a moment and redirect
      setTimeout(() => {
        router.push(`/send/${registration.hackathonUrl}?success=true&registrationId=${registrationId}`);
      }, 2000);
    } catch (err) {
      console.error(err);
      setIsProcessing(false);
      alert("Failed to process simulation. Please try again.");
    }
  };

  return (
    <>
      <Head>
        <title>Secured Payment Gateway | Project Hackathon</title>
      </Head>

      <div className="min-h-screen bg-[#09090b] text-neutral-100 flex items-center justify-center p-4 selection:bg-[#6366f1]/30">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1e1b4b]/20 via-transparent to-transparent pointer-events-none" />

        <div className="w-full max-w-xl bg-[#121214] border border-neutral-800 rounded-3xl overflow-hidden shadow-2xl relative z-10">
          
          {/* Header */}
          <div className="border-b border-neutral-800 px-6 py-5 flex items-center justify-between bg-gradient-to-r from-neutral-900 to-neutral-950">
            <div className="flex items-center space-x-3">
              <div className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs tracking-wider uppercase font-semibold text-neutral-400">Secure Payment Simulation</span>
            </div>
            <div className="text-xs text-neutral-500">
              ID: <span className="font-mono">{registrationId?.toString().substring(0, 8)}...</span>
            </div>
          </div>

          {!paymentSuccess ? (
            <div className="p-6 md:p-8 space-y-6">
              
              {/* Order Info */}
              <div className="bg-neutral-900/60 border border-neutral-800/80 rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h3 className="text-sm text-neutral-400 font-medium uppercase tracking-wider">Registration For</h3>
                  <p className="text-lg font-semibold text-white mt-1">Team: {registration.teamName}</p>
                  <p className="text-xs text-indigo-400 mt-1">
                    {registration.members.length} member(s) • {registration.hackathonUrl}
                  </p>
                </div>
                <div className="text-left md:text-right border-t md:border-t-0 border-neutral-800 pt-3 md:pt-0">
                  <h3 className="text-sm text-neutral-400 font-medium uppercase tracking-wider">Total Amount</h3>
                  <p className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400 mt-0.5">
                    $15.00 <span className="text-xs text-neutral-400 font-normal">USD</span>
                  </p>
                </div>
              </div>

              {/* Loader overlay */}
              {isProcessing && (
                <div className="flex flex-col items-center justify-center py-12 space-y-6">
                  <div className="relative">
                    <div className="h-16 w-16 rounded-full border-4 border-indigo-900/30 border-t-indigo-500 animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <svg className="h-6 w-6 text-indigo-400 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                  </div>
                  <div className="text-center space-y-2">
                    <p className="text-lg font-medium text-white">Simulating Checkout</p>
                    <p className="text-sm text-neutral-400 font-mono tracking-wide">{processStep}</p>
                  </div>
                </div>
              )}

              {!isProcessing && (
                <form onSubmit={handlePaymentSubmit} className="space-y-6">
                  
                  {/* Select Payment Method */}
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-3">
                      Payment Mode
                    </span>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("card")}
                        className={`flex items-center justify-center space-x-3 py-3.5 px-4 rounded-xl border font-medium text-sm transition-all duration-200 ${
                          paymentMethod === "card"
                            ? "bg-indigo-600/10 border-indigo-500 text-white shadow-md shadow-indigo-500/5"
                            : "bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-850"
                        }`}
                      >
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                        </svg>
                        <span>Card Checkout</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("upi")}
                        className={`flex items-center justify-center space-x-3 py-3.5 px-4 rounded-xl border font-medium text-sm transition-all duration-200 ${
                          paymentMethod === "upi"
                            ? "bg-indigo-600/10 border-indigo-500 text-white shadow-md shadow-indigo-500/5"
                            : "bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-850"
                        }`}
                      >
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                        </svg>
                        <span>UPI / QR Scan</span>
                      </button>
                    </div>
                  </div>

                  {paymentMethod === "card" ? (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs text-neutral-400 uppercase font-semibold mb-1.5">Cardholder Name</label>
                        <input
                          type="text"
                          required
                          value={cardName}
                          onChange={(e) => setCardName(e.target.value)}
                          placeholder="e.g. Alex Rivera"
                          className="w-full bg-[#161619] border border-neutral-800 rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-neutral-400 uppercase font-semibold mb-1.5">Card Number</label>
                        <input
                          type="text"
                          required
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder="4111 2222 3333 4444"
                          className="w-full bg-[#161619] border border-neutral-800 rounded-xl px-4 py-3 text-sm font-mono text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-neutral-400 uppercase font-semibold mb-1.5">Expiry Date</label>
                          <input
                            type="text"
                            required
                            value={expiry}
                            onChange={(e) => setExpiry(e.target.value)}
                            placeholder="MM/YY"
                            maxLength={5}
                            className="w-full bg-[#161619] border border-neutral-800 rounded-xl px-4 py-3 text-sm text-center font-mono text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-neutral-400 uppercase font-semibold mb-1.5">CVV</label>
                          <input
                            type="password"
                            required
                            value={cvv}
                            onChange={(e) => setCvv(e.target.value)}
                            placeholder="***"
                            maxLength={4}
                            className="w-full bg-[#161619] border border-neutral-800 rounded-xl px-4 py-3 text-sm text-center font-mono text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#161619] border border-neutral-800 rounded-2xl p-6 flex flex-col items-center justify-center space-y-4">
                      {/* Sim QR Code */}
                      <div className="h-44 w-44 bg-white p-3 rounded-2xl flex items-center justify-center border border-indigo-250 shadow-md">
                        {/* We draw a nice simulated QR code with CSS */}
                        <div className="relative w-full h-full flex flex-wrap p-1 gap-1">
                          <div className="absolute inset-0 m-3 border-4 border-black" />
                          <div className="absolute top-1 left-1 w-10 h-10 border-4 border-black bg-white" />
                          <div className="absolute top-1 right-1 w-10 h-10 border-4 border-black bg-white" />
                          <div className="absolute bottom-1 left-1 w-10 h-10 border-4 border-black bg-white" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-[10px] font-bold tracking-tighter text-indigo-600 bg-white px-1 border border-indigo-200">PAY MOCK</span>
                          </div>
                          {/* Random dot layout */}
                          <div className="w-full h-full grid grid-cols-6 grid-rows-6 gap-1 opacity-20 bg-black" />
                        </div>
                      </div>
                      <div className="text-center space-y-1">
                        <p className="text-sm font-semibold text-white">Scan QR Code using any UPI app</p>
                        <p className="text-xs text-neutral-400">Supported: GPay, PhonePe, Paytm, BHIM</p>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 py-4 font-semibold text-sm hover:from-indigo-600 hover:to-purple-700 active:scale-[0.98] transition-all shadow-lg shadow-indigo-500/20"
                  >
                    Simulate Payment of $15.00
                  </button>
                </form>
              )}

            </div>
          ) : (
            /* Success Screen */
            <div className="p-8 text-center space-y-6">
              <div className="mx-auto h-20 w-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 animate-bounce">
                <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-white">Payment Successful!</h2>
                <p className="text-neutral-400 text-sm">Thank you, your team registration fee is fully settled.</p>
              </div>

              <div className="max-w-xs mx-auto border-t border-neutral-800/80 pt-4 text-xs font-mono text-neutral-500">
                Redirecting you to the hackathon project submission page...
              </div>
            </div>
          )}

          {/* Secure Footer */}
          <div className="border-t border-neutral-800 bg-[#0f0f11] px-6 py-4 flex items-center justify-center space-x-2 text-xs text-neutral-500">
            <svg className="h-4 w-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <span>256-bit SSL Encrypted Transaction</span>
          </div>

        </div>
      </div>
    </>
  );
}
