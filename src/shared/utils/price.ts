/** Which unit the list price (`price`) of a place is for. */
export const isPricedByHour = (priceUnit?: string | null) =>
  /giờ/i.test(priceUnit ?? "");
