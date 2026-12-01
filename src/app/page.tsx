import { Observatory } from "@/components/observatory"
import { getLive } from "@/lib/jma"

export const dynamic = "force-dynamic"

export default async function Page() {
  const report = await getLive()
  return <Observatory initial={report} />
}
