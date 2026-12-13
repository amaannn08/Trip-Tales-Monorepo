export function destination(path?: string | null) {
  return path &&
    /^\/(posts\/new|posts\/[a-f0-9-]{36}\/edit|my-posts|account)$/.test(path)
    ? path
    : "/";
}
