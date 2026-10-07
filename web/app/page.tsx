import { Studio } from "@/components/Studio";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const film = sp.film === "1";
  const view = typeof sp.view === "string" ? sp.view : null;
  const at = Number(typeof sp.at === "string" ? sp.at : 0) || 0;
  return <Studio film={film} initialView={view} at={at} />;
}
