import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getChampionship } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const c = await getChampionship();
  const name = c?.name ?? "Olympiads";

  return (
    <>
      <Header championship={name} />
      {children}
      <Footer championship={name} />
    </>
  );
}