// store/api/index.js
import {
	baseApi,
	baseQueryWithRetry,
	getCloudinaryUrl,
	processProductsWithImages,
	processVendorsWithImages,
} from './baseApi';

// Export the single API
export { baseApi };

// Export utility functions
export {
	baseQueryWithRetry,
	getCloudinaryUrl,
	processProductsWithImages,
	processVendorsWithImages,
};

// Export all hooks from the single baseApi
export const {
	// ✅ FIXED: Add ALL auth hooks (both queries and mutations)
	useValidateSessionQuery,
	useRegisterWithEmailMutation,
	useLoginWithEmailMutation,
	useRegisterWithGoogleMutation,
	useLoginWithGoogleMutation,
	useLogoutMutation, // ← This was missing!

	// Vendor hooks
	useGetAllVendorsQuery,
	useGetVendorByIdQuery,
	useGetVendorProfileQuery,
	useUpdateVendorProfileMutation,
	useGetVendorDashboardQuery,
	useGetVendorAnalyticsQuery,
	useSearchVendorsQuery,
	useGetRecentActivitiesQuery,
	useGetPerformanceMetricsQuery,
	useValidateVendorSessionQuery,
	useGetVendorPlanQuery,
	useGetAnalyticsDataQuery,
	useGetCategoryBreakdownQuery,

	// Category hooks
	useGetAllCategoriesQuery,
	useGetCategoryByIdQuery,
	useGetCategoryStatsQuery,
	useGetVendorAvailableCategoriesQuery,
	useGetVendorSelectedCategoriesQuery,
	useUpdateVendorSelectedCategoriesMutation,
	useCreateVendorCategoryMutation,
	useUpdateVendorCategoryMutation,
	useDeleteVendorCategoryMutation,
	useGetParentCategoriesQuery,
	useGetMyCategoriesWithStatsQuery,

	// Product hooks
	useGetMyProductsQuery,
	useGetMyTopProductsQuery,
	useGetAllProductsQuery,
	useGetProductByIdQuery,
	useCreateProductMutation,
	useUpdateProductMutation,
	useToggleProductStatusMutation,
	useDeleteProductMutation,
	useGetProductAnalyticsQuery,
	useBulkUpdateProductsMutation,
	useGetVendorDashboardStatsQuery,

	// Message hooks
	useSendMessageMutation,
	useGetMyMessagesQuery,
	useGetUserMessagesQuery,
	useGetVendorMessagesQuery,
	useGetMessageStatsQuery,
	useGetUnreadCountQuery,
	useMarkMessageAsReadMutation,
	useMarkMultipleAsReadMutation,
	useReplyToMessageMutation,
	useDeleteMessageMutation,

	// Review hooks
	useCreateReviewMutation,
	useGetVendorReviewsQuery,
	useGetMyReviewsQuery,
	useGetUserReviewsQuery,
	useGetReviewStatsQuery,
	useRespondToReviewMutation,
	useUpdateVendorImagesMutation,
	useUpdateReviewMutation,
	useDeleteReviewMutation,
	useUploadPortfolioImagesMutation,
	useDeletePortfolioImageMutation,
	useGetAvailableTagsQuery,
	useGetPopularTagsQuery,
	useGetAllTagsQuery,
	useAddTagMutation,
	useGetTagStatsQuery,
	useBulkTagOperationsMutation,
	useCompleteVendorRegistrationMutation,
	useAdminCreateCategoryMutation,
	useAdminDeleteCategoryMutation,
} = baseApi;

// ✅ FIXED: Update grouped auth hooks to include all auth hooks
export const authHooks = {
	useValidateSessionQuery,
	useRegisterWithEmailMutation,
	useLoginWithEmailMutation,
	useRegisterWithGoogleMutation,
	useLoginWithGoogleMutation,
	useLogoutMutation, // ← Add this here too
};

export const vendorHooks = {
	useGetAllVendorsQuery,
	useGetVendorByIdQuery,
	useGetVendorProfileQuery,
	useUpdateVendorProfileMutation,
	useGetVendorDashboardQuery,
	useGetVendorAnalyticsQuery,
	useSearchVendorsQuery,
	useGetRecentActivitiesQuery,
	useGetPerformanceMetricsQuery,
	useValidateVendorSessionQuery,
	useGetVendorPlanQuery,
	useGetAnalyticsDataQuery,
	useGetCategoryBreakdownQuery,
};

// ... rest of your existing code remains the same
