import type { BanksResponse } from "./schemas/bank";

const getBankOptions = (banks?: BanksResponse) =>
  banks?.map(({ bank, name }) => ({ value: bank, label: name.ko })) ?? [];

export { getBankOptions };
