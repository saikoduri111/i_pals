import { SignupForm } from "@/components/auth/SignupForm";
import { CardTitle, CardDescription, CardHeader } from "@/components/ui/card";

export default function SignupPage() {
  return (
    <>
      <CardHeader className="text-center p-0 mb-6">
        <CardTitle className="text-2xl">Create an Account</CardTitle>
        <CardDescription>Join Nifty Trader to start virtual trading.</CardDescription>
      </CardHeader>
      <SignupForm />
    </>
  );
}
