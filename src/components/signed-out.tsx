export function SignedOut() {
  return (
    <div className="space-y-2">
      <h1 className="text-[1.75rem] font-normal tracking-tight text-foreground">Sign in required</h1>
      <p className="max-w-2xl text-base text-muted-foreground">
        GoWarm shows stored Reddit activity only after you sign in through Cloudflare Access.
      </p>
    </div>
  );
}
