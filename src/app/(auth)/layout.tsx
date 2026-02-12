import { Bird } from "lucide-react";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2">
          <Bird className="h-10 w-10 text-primary" />
          <span className="text-2xl font-bold tracking-tight">coldBirds</span>
        </div>
        {children}
      </div>
    </div>
  );
}
