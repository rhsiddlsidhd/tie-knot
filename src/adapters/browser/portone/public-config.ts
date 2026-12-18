// 웹훅도 같은 상점 ID를 검증하므로 브라우저 SDK에 의존하지 않는다.
const getPortOneStoreId = () => process.env.NEXT_PUBLIC_PORTONE_STORE_ID;
const getPortOneChannelKey = () => process.env.NEXT_PUBLIC_PORTONE_CHANNEL_KEY;

export { getPortOneStoreId, getPortOneChannelKey };
