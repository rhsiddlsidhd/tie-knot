// 조회 조건과 DTO의 선택 필드만 얕게 복사한다. null은 명시적인 값으로 유지한다.
const isDefined = <T>(value: T): value is Exclude<T, undefined> =>
  value !== undefined;

const definedFields = <T extends Record<string, unknown>>(fields: T) => {
  const result: { [K in keyof T]?: Exclude<T[K], undefined> } = {};
  for (const key in fields) {
    const value = fields[key];
    if (Object.hasOwn(fields, key) && isDefined(value)) result[key] = value;
  }
  return result;
};

export { definedFields };
