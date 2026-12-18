import "client-only";

const getPortOneStoreId = () => process.env.NEXT_PUBLIC_PORTONE_STORE_ID;
const getPortOneChannelKey = () => process.env.NEXT_PUBLIC_PORTONE_CHANNEL_KEY;

export { getPortOneStoreId, getPortOneChannelKey };
