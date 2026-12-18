import { getTimeDiff } from "@/lib/date";

const calculateCountdown = ({
  weddingDate,
  now,
}: {
  weddingDate: Date;
  now?: Date;
}) => {
  const { days, hours, minutes, seconds } = getTimeDiff(weddingDate, now);

  return {
    days,
    hour: hours,
    min: minutes,
    sec: seconds,
  };
};

const updateCountdownMessage = (weddingDate: Date, now?: Date): string => {
  const { days, hours, minutes } = getTimeDiff(weddingDate, now);

  if (days > 0) return `결혼식까지 ${days}일 남았습니다`;
  if (hours > 0) return `결혼식까지 ${hours}시간 남았습니다`;
  if (minutes > 0) return `결혼식까지 ${minutes}분 남았습니다`;

  return "결혼식이 끝났습니다";
};

export { calculateCountdown, updateCountdownMessage };
