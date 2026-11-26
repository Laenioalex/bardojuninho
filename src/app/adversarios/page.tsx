import { PublicDashboard, type SeasonParams } from "../public-dashboard";

export default function Page({ searchParams }: { searchParams: SeasonParams }) {
  return <PublicDashboard section="opponents" searchParams={searchParams} />;
}
