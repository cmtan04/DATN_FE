export const LocationEndpoint = {
  GET_LOCATIONS: "/locations",
  GET_LOCATION_BY_FILTER: "/locations",
  GET_LOCATION_BY_CODE: "/locations",
  GET_ALL_LOCATION_TYPE: "/locations/location-types",
  GET_SERVICES: "/services",
  GET_RELATED_LOCATIONS: "/locations/:id/related",
  GET_AVAILABLE_ROOMS: "/booking/available-rooms",
  GET_AVAILABLE_ROOMS_PREVIEW: "/booking/available-rooms/preview",
  CREATE_BOOKING: "/booking",
  CANCEL_BOOKING: "/booking/:id",
  GET_LOCATION_REVIEWS: (locationId: string | number) =>
    `/location-reviews/location/${locationId}`,
  CREATE_LOCATION_REVIEW: "/location-reviews",
  REPORT_LOCATION_REVIEW: (reviewId: string | number) =>
    `/location-reviews/${reviewId}/report`,
  GET_LOCATION_QUESTIONS: (locationId: string | number) =>
    `/location-questions/location/${locationId}`,
  CREATE_LOCATION_QUESTION: "/location-questions",
  TOGGLE_FAVORITE_LOCATION: (id: string | number) =>
    `/locations/${id}/toggle-favourite`,
  LOCATION_MEDIA: (id: string | number) => `/locations/${id}/media`,
  LOCATION_CONTENT: (id: string | number) => `/locations/${id}/content`,
} as const;
