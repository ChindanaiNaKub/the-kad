// OpenNext expects `CloudflareEnv`; cf generates the authoritative bindings as `Cloudflare.Env`.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface CloudflareEnv extends Cloudflare.Env {}
