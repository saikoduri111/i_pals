import { AppLogo } from "@/components/common/AppLogo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <AppLogo iconSize={32} textSize="text-3xl" />
        </div>
        <div className="bg-card p-6 sm:p-8 rounded-lg shadow-xl">
          {children}
        </div>
      </div>
    </div>
  );
}
