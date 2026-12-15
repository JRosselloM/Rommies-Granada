import Image from "next/image";
import { Link } from "@/i18n/navigation";

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-border bg-card/80 shadow-primary/10 rounded-3xl border p-8 shadow-2xl backdrop-blur-xl">
      <Link href="/" className="mb-8 flex items-center gap-2 font-semibold">
        <Image
          src="/logo.png"
          alt=""
          width={40}
          height={40}
          className="size-10 rounded-xl"
        />
        <span>RoomieMatch</span>
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p className="text-muted-foreground mt-2 mb-8 text-sm">{subtitle}</p>
      {children}
    </div>
  );
}
