import { ArrowLeft, Building2, Check, ExternalLink, Mail, Server, ShieldCheck } from "lucide-react"
import { planned } from "@/lib/planned"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"
import { AppHeader, SubFooter } from "@/components/mosaic/app-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { AFFILIATIONS, getAccount, ROLES, setAccount, TERMS_VERSION, updateAccount, useAccount } from "@/case/account"
import { STORAGE_MODES, type StorageMode } from "@/case/case-store"
import { cn } from "@/lib/utils"

// First sign-in, from the splash to the dashboard (Figma: "Explorations:
// Onboarding Flow", 01–05; ONB-01–05, #39–#43). Updated for later decisions:
//   - D7 (2026-12-09): Clerk, self-registration, no approval, so sign-up has
//     no "set up by your lab" path and is followed by email verification
//     (#114). The sign-in method itself is still open; both drawn options stay.
//   - D1 (2026-12-09/11): the two modes, "DPAA-safe" preselected.
// Sign-in is pretend and nothing leaves the browser.

const go = (route: string) => (window.location.hash = `#/${route}`)

const PLACEHOLDER_LEGAL = () => planned("Terms, Privacy Policy and License", "The text is being drafted.")

export function Splash() {
  const [email, setEmail] = useState("")
  // A returning user: straight to the dashboard with their cases.
  const signIn = () => {
    setAccount({
      name: "Jordan Rivera",
      email: email || "jrivera@agency.gov",
      affiliation: "Michigan State University",
      role: "Practitioner",
      title: "",
      verified: true,
      terms: { version: TERMS_VERSION, at: "3 Dec 2026" },
      defaultStorage: "dpaa-safe",
      fresh: false,
      welcomed: true,
    })
    go("dashboard")
  }
  return (
    <Frame
      footer={
        <footer className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t px-6 py-4 text-xs text-muted-foreground lg:px-12">
          <span>MOSAIC · Michigan State University and NCSA, University of Illinois</span>
          <span className="flex-1" />
          <Badge variant="outline">Legal text is placeholder (D9)</Badge>
          <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={PLACEHOLDER_LEGAL}>
            Privacy Policy
          </Button>
          <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={PLACEHOLDER_LEGAL}>
            Terms of Use
          </Button>
          <span>About</span>
        </footer>
      }
    >
      <div className="grid w-full max-w-[1040px] items-center gap-12 md:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex flex-col gap-6">
          <h1 className="text-4xl font-semibold tracking-wide text-primary">MOSAIC</h1>
          <p className="text-lg">
            Estimate sex, stature, population affinity and age-at-death from skeletal and dental remains, in one standardized workflow.
          </p>
          <PrivacySummary />
        </div>
        <section aria-labelledby="sign-in" className="flex flex-col gap-5 rounded-xl border p-6">
          <div className="flex flex-col gap-1">
            <h2 id="sign-in" className="text-lg font-semibold text-primary">
              Sign in
            </h2>
            <p className="text-sm text-muted-foreground">Use your institution account, or your work email.</p>
          </div>
          <Button onClick={signIn}>
            <Building2 /> Continue with your institution
          </Button>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <Separator className="flex-1" /> or <Separator className="flex-1" />
          </div>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              signIn()
            }}
          >
            <Field>
              <FieldLabel htmlFor="signin-email">Work email</FieldLabel>
              <Input id="signin-email" type="email" placeholder="name@agency.gov" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Button type="submit" variant="outline">
              <Mail /> Continue with email
            </Button>
          </form>
          <Separator />
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            New to MOSAIC?
            <Button variant="link" size="sm" className="h-auto p-0" onClick={() => go("sign-up")}>
              Create an account
            </Button>
          </p>
        </section>
      </div>
    </Frame>
  )
}

function PrivacySummary() {
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-primary/[0.04] p-5">
      <p className="flex items-center gap-2 text-sm font-medium">
        <ShieldCheck className="size-4" /> What MOSAIC sends, what it keeps
      </p>
      <p className="text-sm text-muted-foreground">
        Read the Privacy Policy before you sign in. Case data is never used for research unless you submit it yourself.
      </p>
      <Button variant="link" size="sm" className="h-auto self-start p-0" onClick={PLACEHOLDER_LEGAL}>
        Read the Privacy Policy <ExternalLink />
      </Button>
    </div>
  )
}

export function SignUp() {
  // Coming back from Verify ("Wrong email?") keeps what was typed.
  const [form, setForm] = useState(() => {
    const a = getAccount()
    return { name: a?.name ?? "", email: a?.email ?? "", affiliation: a?.affiliation ?? "", role: a?.role ?? "", title: a?.title ?? "" }
  })
  const [tried, setTried] = useState(false)
  const missing = {
    name: !form.name.trim(),
    email: !/^\S+@\S+\.\S+$/.test(form.email),
    affiliation: !form.affiliation.trim(),
    role: !form.role,
  }
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }))
  const submit = () => {
    setTried(true)
    if (Object.values(missing).some(Boolean)) return
    setAccount({ ...form, verified: false, fresh: true, welcomed: false })
    go("verify")
  }
  const err = (k: keyof typeof missing) => tried && missing[k]

  return (
    <Frame>
      <Card width={520}>
        <Button variant="ghost" size="sm" className="self-start" onClick={() => go("welcome")}>
          <ArrowLeft /> Back to sign in
        </Button>
        <Heading title="Create your MOSAIC account">Tell us who you are and where you work, so the project team can see who uses MOSAIC.</Heading>
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <Field data-invalid={err("name") || undefined}>
            <FieldLabel htmlFor="su-name">Full name</FieldLabel>
            <Input id="su-name" autoFocus value={form.name} onChange={(e) => set("name")(e.target.value)} aria-invalid={err("name")} />
            {err("name") && <FieldError>Enter your name.</FieldError>}
          </Field>
          <Field data-invalid={err("email") || undefined}>
            <FieldLabel htmlFor="su-email">Work email</FieldLabel>
            <Input
              id="su-email"
              type="email"
              placeholder="name@agency.gov"
              value={form.email}
              onChange={(e) => set("email")(e.target.value)}
              aria-invalid={err("email")}
            />
            {err("email") ? (
              <FieldError>Enter an email address like name@agency.gov.</FieldError>
            ) : (
              <FieldDescription>Use your institution or agency email. We'll send a code to check it.</FieldDescription>
            )}
          </Field>
          <Field data-invalid={err("affiliation") || undefined}>
            <FieldLabel htmlFor="su-affiliation">Affiliation</FieldLabel>
            <Input
              id="su-affiliation"
              list="su-affiliations"
              placeholder="Start typing your institution or agency"
              value={form.affiliation}
              onChange={(e) => set("affiliation")(e.target.value)}
              aria-invalid={err("affiliation")}
            />
            <datalist id="su-affiliations">
              {AFFILIATIONS.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
            {err("affiliation") ? (
              <FieldError>Choose your institution, or "Independent practitioner or researcher".</FieldError>
            ) : (
              <FieldDescription>No institution? Choose "Independent practitioner or researcher".</FieldDescription>
            )}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={err("role") || undefined}>
              <FieldLabel htmlFor="su-role">Role</FieldLabel>
              <Select value={form.role} onValueChange={set("role")}>
                <SelectTrigger id="su-role" aria-invalid={err("role")} className="w-full">
                  <SelectValue placeholder="Choose a role" />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {err("role") && <FieldError>Choose a role.</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="su-title">Title (optional)</FieldLabel>
              <Input id="su-title" placeholder="e.g. Forensic anthropologist" value={form.title} onChange={(e) => set("title")(e.target.value)} />
            </Field>
          </div>
          <Button type="submit" className="mt-2">
            Create account
          </Button>
          <p className="text-xs text-muted-foreground">Next, you'll check your email, then accept the Terms of Use and Privacy Policy.</p>
        </form>
      </Card>
    </Frame>
  )
}

// Email verification (#114). Clerk sends a code; any six digits work here.
export function Verify() {
  const account = useAccount()
  const [code, setCode] = useState("")
  const [tried, setTried] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!account) go("welcome")
  }, [account])
  if (!account) return null
  const ok = /^\d{6}$/.test(code)
  return (
    <Frame>
      <Card width={480}>
        <Heading title="Check your email">
          We sent a six-digit code to <span className="font-medium text-foreground">{account.email}</span>. Enter it to confirm the address is yours.
        </Heading>
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            setTried(true)
            if (!ok) return ref.current?.focus()
            updateAccount({ verified: true })
            go("terms")
          }}
        >
          <Field data-invalid={(tried && !ok) || undefined}>
            <FieldLabel htmlFor="verify-code">Code</FieldLabel>
            <Input
              id="verify-code"
              ref={ref}
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="max-w-[180px] font-mono tracking-[0.3em]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              aria-invalid={tried && !ok}
            />
            {tried && !ok ? (
              <FieldError>Enter the six digits from the email.</FieldError>
            ) : (
              <FieldDescription>In the prototype, any six digits work.</FieldDescription>
            )}
          </Field>
          <div className="flex items-center gap-3">
            <Button type="submit">Verify email</Button>
            <Button type="button" variant="ghost" onClick={() => toast(`A new code is on its way to ${account.email}. (Not really: this is the prototype.)`)}>
              Send a new code
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Wrong email?{" "}
            <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => go("sign-up")}>
              Change it
            </Button>
          </p>
        </form>
      </Card>
    </Frame>
  )
}

function Steps({ step, label }: { step: 1 | 2; label: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs text-muted-foreground">
        Step {step} of 2 · {label}
      </span>
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={2} aria-valuenow={step}>
        <div className={cn("h-full rounded-full bg-primary", step === 1 ? "w-1/2" : "w-full")} />
      </div>
    </div>
  )
}

// Accepting the terms (ONB-02, #40): can't be skipped, and MOSAIC keeps a
// record of which version was accepted and when.
export function Terms() {
  const [agreed, setAgreed] = useState(false)
  useEffect(() => {
    if (!getAccount()) go("welcome")
  }, [])
  return (
    <Frame>
      <Card width={600}>
        <Steps step={1} label="Terms" />
        <Heading title="Accept the terms to use MOSAIC">Read what MOSAIC sends and keeps, then accept the Terms of Use and the Privacy Policy.</Heading>
        <div className="flex flex-col gap-3 rounded-lg bg-muted/60 p-5 text-sm">
          <p className="flex items-center gap-2 font-medium">
            What MOSAIC sends, what it keeps <span className="flex-1" />
            <Badge variant="outline">Placeholder (D9)</Badge>
          </p>
          <p className="flex gap-3">
            <Server className="mt-0.5 size-4 shrink-0" /> Your recorded values go to the server only to run an Analysis.
          </p>
          <p className="flex gap-3">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" /> Case data is never used for research.
          </p>
          <p className="flex gap-3">
            <Check className="mt-0.5 size-4 shrink-0" /> MOSAIC keeps a record that you accepted these terms: which version, and when.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={PLACEHOLDER_LEGAL}>
            Privacy Policy <ExternalLink />
          </Button>
          <Button variant="outline" size="sm" onClick={PLACEHOLDER_LEGAL}>
            Terms of Use <ExternalLink />
          </Button>
        </div>
        <Separator />
        <label className="flex cursor-pointer items-center gap-3 text-sm">
          <Checkbox checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} />
          I've read and accept the Terms of Use and the Privacy Policy.
        </label>
        <div className="flex items-center gap-3">
          {/* The way out without accepting (Figma 07 has the same). */}
          <Button variant="ghost" onClick={() => go("welcome")}>
            Sign out
          </Button>
          <span className="text-xs text-muted-foreground">Terms version {TERMS_VERSION}</span>
          <span className="flex-1" />
          <Button
            disabled={!agreed}
            onClick={() => {
              updateAccount({ terms: { version: TERMS_VERSION, at: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) } })
              go("storage-default")
            }}
          >
            Accept and continue
          </Button>
        </div>
      </Card>
    </Frame>
  )
}

// The default storage mode (ONB-03, #41). DPAA-safe is preselected.
export function StorageDefault() {
  const [mode, setMode] = useState<StorageMode>(() => getAccount()?.defaultStorage ?? "dpaa-safe")
  useEffect(() => {
    if (!getAccount()) go("welcome")
  }, [])
  return (
    <Frame>
      <Card width={640}>
        <Steps step={2} label="Where your cases are kept" />
        <Heading title="How should MOSAIC keep your cases?">
          This is the default for new cases. You can change it for any one case, and later in Settings.
        </Heading>
        <RadioGroup value={mode} onValueChange={(v) => setMode(v as StorageMode)} aria-label="Default storage mode" className="gap-3">
          {(Object.keys(STORAGE_MODES) as StorageMode[]).map((m) => (
            <label
              key={m}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border p-4",
                mode === m && "border-primary bg-primary/[0.04]",
              )}
            >
              <RadioGroupItem value={m} className="mt-0.5" />
              <span className="flex flex-col gap-1">
                <span className="text-sm font-medium">{STORAGE_MODES[m].name}</span>
                <span className="text-sm text-muted-foreground">{STORAGE_MODES[m].detail}</span>
              </span>
            </label>
          ))}
        </RadioGroup>
        <Button variant="link" size="sm" className="h-auto self-start p-0" onClick={PLACEHOLDER_LEGAL}>
          What MOSAIC sends and keeps <ExternalLink />
        </Button>
        <Separator />
        <div className="flex items-center">
          <Button variant="ghost" onClick={() => go("terms")}>
            <ArrowLeft /> Back
          </Button>
          <span className="flex-1" />
          <Button
            onClick={() => {
              updateAccount({ defaultStorage: mode })
              go("dashboard")
            }}
          >
            Continue
          </Button>
        </div>
      </Card>
    </Frame>
  )
}

function Heading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold text-primary">{title}</h1>
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  )
}

function Card({ width, children }: { width: number; children: ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-6 rounded-xl border p-8" style={{ maxWidth: width }}>
      {children}
    </div>
  )
}

function Frame({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex h-svh flex-col">
      <AppHeader signedOut />
      <main className="flex min-h-0 flex-1 items-start justify-center overflow-y-auto px-4 py-12 md:items-center">{children}</main>
      {footer}
      <SubFooter>
        <span className="hidden sm:inline">Prototype for testing · not part of MOSAIC · sign-in is pretend and nothing is sent</span>
        <a href="#/guide" className="ml-auto hover:text-foreground hover:underline">
          Design updates
        </a>
      </SubFooter>
    </div>
  )
}
