import { ConfigProvider } from "@/config/config-context"
import { useHashRoute } from "@/lib/use-hash-route"
import { Prototype } from "@/screens/app-shell"
import { Guide } from "@/routes/guide"
import { KitchenSink } from "@/routes/kitchen-sink"
import { Parts } from "@/routes/parts"
import { Results } from "@/routes/results"
import { ResultsOptions } from "@/routes/results-options"
import { CasePage } from "@/screens/case-page"
import { ArchivedCases, Dashboard } from "@/screens/dashboard"
import { Inventory } from "@/screens/inventory"
import { NewCase } from "@/screens/new-case"
import { SignUp, Splash, StorageDefault, Terms, Verify } from "@/screens/onboarding"

export default function App() {
  const hashRoute = useHashRoute()
  // A route can carry a query: #/results?case=a-016&v=2&from=case
  const [route, query = ""] = hashRoute.split("?")

  if (route === "/kitchen-sink") return <KitchenSink />
  if (route === "/parts") return <Parts />
  if (route === "/guide") return <Guide />
  if (route === "/results-options") return <ResultsOptions />
  if (route === "/results") return <Results params={new URLSearchParams(query)} />
  if (route === "/welcome") return <Splash />
  if (route === "/sign-up") return <SignUp />
  if (route === "/verify") return <Verify />
  if (route === "/terms") return <Terms />
  if (route === "/storage-default") return <StorageDefault />
  if (route === "/dashboard") return <Dashboard />
  if (route === "/archived") return <ArchivedCases />
  if (route.startsWith("/case/")) return <CasePage id={route.slice("/case/".length)} />
  if (route === "/new-case") return <NewCase />
  if (route === "/inventory") return <Inventory />
  // A case set up in New case → Inventory. "#/" stays the demo Workup that
  // the guide's Try it links open.
  if (route === "/workup")
    return (
      <ConfigProvider>
        <Prototype fromCase />
      </ConfigProvider>
    )

  return (
    <ConfigProvider>
      <Prototype />
    </ConfigProvider>
  )
}
