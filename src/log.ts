const ts = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

export const log = {
  info: (m: string) => console.log(`\x1b[2m${ts()}\x1b[0m ${m}`),
  ok: (m: string) => console.log(`\x1b[2m${ts()}\x1b[0m \x1b[32m${m}\x1b[0m`),
  warn: (m: string) => console.log(`\x1b[2m${ts()}\x1b[0m \x1b[33m${m}\x1b[0m`),
  err: (m: string) => console.log(`\x1b[2m${ts()}\x1b[0m \x1b[31m${m}\x1b[0m`),
  banner: (m: string) => console.log(`\x1b[35m${m}\x1b[0m`),
};
