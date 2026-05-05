import { randomUUID } from "node:crypto";

const LEVEL_WEIGHT = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40
};

export function createLogger({ level = "info", stream = process.stdout } = {}) {
  const minimumLevel = LEVEL_WEIGHT[level] ?? LEVEL_WEIGHT.info;

  function writeLog(entryLevel, event, context = {}) {
    if ((LEVEL_WEIGHT[entryLevel] ?? LEVEL_WEIGHT.info) < minimumLevel) {
      return;
    }

    const payload = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      level: entryLevel,
      event,
      ...context
    };

    stream.write(`${JSON.stringify(payload)}\n`);
  }

  return {
    debug: (event, context) => writeLog("debug", event, context),
    info: (event, context) => writeLog("info", event, context),
    warn: (event, context) => writeLog("warn", event, context),
    error: (event, context) => writeLog("error", event, context)
  };
}
