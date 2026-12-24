export const API = {
  // Auth & Master
  REFRESH_TOKEN: '/auth/refreshToken',
  MASTER_DETAILS: '/master/getMasterDetails',
  GET_DISTRICTS: '/master/getDistricts',
  LOGIN: '/auth/login',
  VERIFY_OTP: '/auth/verifyOTP',
  RESEND_OTP: '/auth/resendOTP?type=phone',
  CHECK_UPDATE: '/master/checkForceUpdate',

  // User
  GET_PROFILE: '/user/getUserProfile',
  DELETE_ACCOUNT: '/user/deleteAccount',
  LOGOUT: '/user/logout',
  EDIT_PROFILE: '/user/updateUserProfile',
  CHANGE_NUMBER: '/user/changePhoneNumber',
  VERIFY_CHANGE_NUMBER: '/user/verifyChangePhoneNumber',
  GET_NOTIFICATIONS: '/user/getAllNotifications',
  UPDATE_NOTIFICATION_SETTINGS: '/user/updateNotificationSettings',
  GET_MY_POSTS: '/post/getMyPosts',
  READ_NOTIFICATION: '/user/readNotification',

  // Post
  CREATE_POST: '/post/createPost',
  GET_POSTS: '/post/getAllPosts',
  LIKE_DISLIKE_POSTS: '/post/likeDislikePost',
  GET_SEARCH_RESULTS: '/post/searchPost',
  GET_POST_COMMENT: '/post/getAllPostComments',
  ADD_COMMENT: '/post/addPostComment',
  LIKE_COMMENT: '/post/likeDislikePostComment',
  REPORT_POST: '/post/reportPost',
  DELTE_POST: '/post/deletePost',
  REPORT_COMMENT: '/post/reportComment',
  DELETE_COMMENT: '/post/deletePostComment',

  // Business
  GET_ALL_BUSINESSES: '/business/getAllBusinessPages',
  GET_BUSINESS_DETAILS: '/business/getBusinessPageDetails',
  CREATE_BUSINESS: '/business/createBusinessPage',
  UPDATE_BUSINESS: '/business/editBusinessPageDetails',
  GET_BUSINESS_DEALS: '/business/getAllBusinessPageDeals',
  POST_BUSINESS_DEALS: '/business/postBusinessDeal',
  DELETE_DEAL: '/business/deleteBusinessDeal',
  LIKE_DEAL: '/business/likeDislikeBusinessDeal',
  LIKE_DEAL_COMMENT: '/business/likeDisLikeBusinessDealComment',
  GET_DEAL_COMMENTS: '/business/getAllBusinessDealComments',
  ADD_DEAL_COMMENT: '/business/addBusinessDealComment',
  DELETE_DEAL_COMMENT: '/business/deleteBusinessDealComment',
  DELETE_BUSINESS: '/business/deleteBusinessPage',

  // Deals
  GET_ALL_DEALS: '/business/getAllDeals',
  REPORT_DEAL: '/business/reportBusinessDeal',
};
