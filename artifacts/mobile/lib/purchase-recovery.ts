// A local stop sign only. Never use this marker as evidence of paid access.
// Queue read/arm/clear across controller replacements in the same JS process.
type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

let queue: Promise<void> = Promise.resolve();
function serial<T>(action: () => Promise<T>): Promise<T> {
  const result = queue.then(action, action);
  queue = result.then(() => undefined, () => undefined);
  return result;
}

export function purchaseRecovery(storage: Storage, backend: string, userId: string) {
  const key = `coverly:pending-ownership:v1:${backend}:${userId}`;
  return {
    pending: () => serial(async () => (await storage.getItem(key)) !== null),
    arm: () => serial(async () => {
      if (await storage.getItem(key) !== null) return false;
      await storage.setItem(key, "1");
      return true;
    }),
    clear: () => serial(() => storage.removeItem(key)),
  };
}

export type PurchaseRecovery = ReturnType<typeof purchaseRecovery>;
