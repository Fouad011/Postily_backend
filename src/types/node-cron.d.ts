declare module 'node-cron' {
  export function schedule(
    cronExpression: string,
    func: () => void | Promise<void>
  ): { stop: () => void; start: () => void };
}
