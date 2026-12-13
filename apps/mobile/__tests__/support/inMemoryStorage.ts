const storedValues = new Map<string, string>();

export const inMemoryStorage = {
  set: (key: string, value: string) => {
    storedValues.set(key, value);
  },
  getString: (key: string) => storedValues.get(key),
  getAllKeys: () => [...storedValues.keys()],
  remove: (key: string) => storedValues.delete(key),
  clearAll: () => storedValues.clear(),
};
