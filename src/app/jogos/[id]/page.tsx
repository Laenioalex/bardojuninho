import { PublicDashboard, type SeasonParams } from "../../public-dashboard";

export default async function MatchPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: SeasonParams;
}) {
  const { id } = await params;
  return <PublicDashboard section="schedule" matchId={id} searchParams={searchParams} />;
}
