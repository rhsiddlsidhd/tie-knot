import { format } from "date-fns";

const formatDateTime = (value: Date | string) =>
  format(new Date(value), "yyyy.MM.dd HH:mm");

export { formatDateTime };
