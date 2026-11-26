import { PublicDashboard, type SeasonParams } from "../../public-dashboard";

export default async function OpponentPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: SeasonParams;
}) {
  const { id } = await params;
  return <PublicDashboard section="opponents" opponentId={id} searchParams={searchParams} />;
}
