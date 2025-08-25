
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import {
	createUserWithEmailAndPassword,
	signInWithEmailAndPassword,
	signInWithPopup,
	signOut,
} from 'firebase/auth';
import { auth, googleProvider } from '../../firebase/config';
import { loginSuccess, logout as logoutAction } from '../slices/authSlice';

class RequestQueue {
	constructor() {
		this.queue = [];
		this.processing = false;
		this.minDelay = 100;
		this.maxRequestsPerSecond = 10;
		this.lastRequestTime = 0;
	}

	async addRequest(requestFn, priority = 0) {
		return new Promise((resolve, reject) => {
			this.queue.push({
				fn: requestFn,
				resolve,
				reject,
				priority,
				timestamp: Date.now(),
			});
			this.queue.sort((a, b) => b.priority - a.priority);
			if (!this.processing) {
				this.processQueue();
			}
		});
	}

	async processQueue() {
		if (this.processing || this.queue.length === 0) return;
		this.processing = true;
		while (this.queue.length > 0) {
			const request = this.queue.shift();
			const now = Date.now();
			const timeSinceLastRequest = now - this.lastRequestTime;
			if (timeSinceLastRequest < this.minDelay) {
				await new Promise((resolve) =>
					setTimeout(resolve, this.minDelay - timeSinceLastRequest)
				);
			}

			try {
				const result = await request.fn();
				request.resolve(result);
				this.lastRequestTime = Date.now();
			} catch (error) {
				if (
					error.message.includes('Rate limited') ||
					error.message.includes('429')
				) {
					console.warn('Rate limited, re-queuing request...');
					this.queue.unshift({ ...request, priority: request.priority - 1 });
					await new Promise((resolve) => setTimeout(resolve, 2000));
				} else {
					request.reject(error);
				}
			}
		}
		this.processing = false;
	}
}
const requestQueue = new RequestQueue();

// Cloudinary helpers
export const getCloudinaryUrl = (publicId, options = {}) => {
	if (!publicId) return null;
	if (publicId.startsWith('http')) return publicId;
	const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
	const CLOUDINARY_BASE_URL =
		import.meta.env.VITE_CLOUDINARY_BASE_URL || 'https://res.cloudinary.com';
	if (!CLOUDINARY_CLOUD_NAME) {
		console.warn('Cloudinary cloud name not configured');
		return '/placeholder-image.jpg';
	}
	const defaultTransforms = 'w_800,h_600,c_fill,q_auto,f_auto';
	const customTransforms = options.transforms || defaultTransforms;
	return `${CLOUDINARY_BASE_URL}/${CLOUDINARY_CLOUD_NAME}/image/upload/${customTransforms}/${publicId}`;
};

// Base query with authentication and rate limiting
const baseQuery = fetchBaseQuery({
	baseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api',
	prepareHeaders: (headers) => {
		const token = localStorage.getItem('token');
		if (token) {
			headers.set('authorization', `Bearer ${token}`);
		}
		return headers;
	},
});

// Enhanced base query with retry logic
const baseQueryWithRetry = async (args, api, extraOptions) => {
	const requestFn = () => baseQuery(args, api, extraOptions);
	try {
		const result = await requestQueue.addRequest(
			requestFn,
			extraOptions?.priority || 0
		);
		// Handle authentication errors
		if (result.error?.status === 401) {
			console.error('Authentication failed - clearing invalid token');
			localStorage.removeItem('token');
			localStorage.removeItem('user');
			localStorage.removeItem('vendorData');
			if (!window.location.pathname.includes('/login')) {
				window.location.href = '/login';
			}
		}
		return result;
	} catch (error) {
		return { error: { status: 'FETCH_ERROR', error: error.message } };
	}
};

// const processMedia = (product) => {
// 	if (!product) return product;

// 	const productObj = product.toObject ? product.toObject() : product;

// 	const mediaOptions = {
// 		width: 300,
// 		height: 533,
// 		crop: 'fill',
// 		quality: 'auto',
// 		fetch_format: 'auto',
// 	};


// 	if (productObj.thumbnailImage) {
// 		if (typeof productObj.thumbnailImage === 'string') {
// 			if (productObj.thumbnailImage.startsWith('http')) {
// 				productObj.processedThumbnail = productObj.thumbnailImage;
// 			} else if (
// 				productObj.thumbnailImage.includes('/') &&
// 				!productObj.thumbnailImage.includes('.')
// 			) {
// 				productObj.processedThumbnail = getImageUrl(productObj.thumbnailImage, mediaOptions);
// 			} else {
// 				const publicId = productObj.thumbnailImage.replace(/\.[^/.]+$/, '');
// 				productObj.processedThumbnail = getImageUrl(`products/${publicId}`, mediaOptions);
// 			}
// 		}
// 		else if (productObj.thumbnailImage.url) {
// 			if (productObj.thumbnailImage.public_id) {
// 				productObj.processedThumbnail = getImageUrl(productObj.thumbnailImage.public_id, mediaOptions);
// 			} else {
// 				productObj.processedThumbnail = productObj.thumbnailImage.url;
// 			}
// 		}
// 	}

// 	if (productObj.gallery && Array.isArray(productObj.gallery)) {
// 		productObj.processedGallery = productObj.gallery.map((media) => {
// 			if (typeof media === 'string') {
// 				if (media.startsWith('http')) {
// 					return { type: 'image', url: media };
// 				} else if (media.includes('/') && !media.includes('.')) {
// 					return { type: 'image', url: getImageUrl(media, mediaOptions) };
// 				} else {
// 					const publicId = media.replace(/\.[^/.]+$/, '');
// 					return { type: 'image', url: getImageUrl(`products/gallery/${publicId}`, mediaOptions) };
// 				}
// 			}
// 			if (typeof media === 'object' && media.url) {
// 				if (media.type === 'video') {
// 					return {
// 						type: 'video',
// 						url: getVideoUrl(media.public_id, mediaOptions),
// 						width: mediaOptions.width,
// 						height: mediaOptions.height,
// 						poster: media.thumbnailUrl
// 							? getImageUrl(media.thumbnailUrl, mediaOptions)
// 							: getImageUrl(media.public_id, mediaOptions),
// 					};
// 				}
// 				return {
// 					type: 'image',
// 					url: getImageUrl(media.public_id, mediaOptions),
// 				};
// 			}
// 			return { type: 'image', url: media };
// 		});
// 	}

// 	return productObj;
// };


// In your baseApi.js file
// export const processProductsWithImages = (products) => {
// 	if (!Array.isArray(products)) return [];
// 	return products.map((product) => ({
// 		...product,

// 		imageUrl:
// 			product.imageUrl ||
// 			getCloudinaryUrl(product.thumbnailImage, {
// 				transforms: 'w_400,h_300,c_fill,q_auto,f_auto',
// 			}),
// 		galleryUrls:
// 			product.galleryUrls ||
// 			product.galleryImages?.map((publicId) =>
// 				getCloudinaryUrl(publicId, {
// 					transforms: 'w_400,h_300,c_fill,q_auto,f_auto',
// 				})
// 			) ||
// 			[],
// 		originalThumbnail: product.thumbnailImage,
// 		originalGallery: product.galleryImages,
// 	}));
// };

export const processProductsWithImages = (products) => {
	if (!Array.isArray(products)) return [];

	return products.map((product) => {
		let imageUrl = '';
		if (!product.imageUrl) {
			if (typeof product.thumbnailImage === 'string') {
				imageUrl = getCloudinaryUrl(product.thumbnailImage, {
					transforms: 'w_400,h_300,c_fill,q_auto,f_auto',
				});
			} else if (product.thumbnailImage && typeof product.thumbnailImage === 'object') {
				if (product.thumbnailImage.public_id) {
					imageUrl = getCloudinaryUrl(product.thumbnailImage.public_id, {
						transforms: 'w_400,h_300,c_fill,q_auto,f_auto',
					});
				} else if (product.thumbnailImage.url) {
					imageUrl = product.thumbnailImage.url;
				}
			}
		} else {
			imageUrl = product.imageUrl;
		}

		let galleryUrls = [];
		const galleryItems = product.galleryImages || product.gallery || [];

		if (Array.isArray(galleryItems)) {
			galleryUrls = galleryItems.map((media) => {
				if (typeof media === 'string') {
					return getCloudinaryUrl(media, {
						transforms: 'w_400,h_300,c_fill,q_auto,f_auto',
					});
				}
				if (media && typeof media === 'object') {
					if (media.type === 'video' && media.public_id) {
						// For videos use a separate function or same with video transforms
						return getCloudinaryUrl(media.public_id, {
							resource_type: 'video',
							transforms: 'w_400,h_300,c_fill,q_auto,f_auto',
						});
					}
					if (media.public_id) {
						// Image object with public_id
						return getCloudinaryUrl(media.public_id, {
							transforms: 'w_400,h_300,c_fill,q_auto,f_auto',
						});
					}
					if (media.url) {
						// fallback use raw url
						return media.url;
					}
				}
				return ''; // fallback empty string if no valid URL
			}).filter(Boolean);
		}

		return {
			...product,
			imageUrl,
			galleryUrls,
		};
	});
};


// export const processVendorsWithImages = (vendors) => {
// 	if (!Array.isArray(vendors)) return [];
// 	return vendors.map((vendor) => ({
// 		...vendor,
// 		profileImageUrl: getCloudinaryUrl(vendor.images?.profileImage, {
// 			transforms: 'w_300,h_300,c_fill,q_auto,f_auto',
// 		}),
// 		coverImageUrl: getCloudinaryUrl(vendor.images?.coverImage, {
// 			transforms: 'w_800,h_400,c_fill,q_auto,f_auto',
// 		}),
// 		portfolioUrls:
// 			vendor.images?.portfolio?.map((img) =>
// 				getCloudinaryUrl(img, {
// 					transforms: 'w_400,h_300,c_fill,q_auto,f_auto',
// 				})
// 			) || [],
// 		originalImages: vendor.images,
// 	}));
// };

export const processVendorsWithImages = (vendors) => {
	if (!Array.isArray(vendors)) return [];

	const resolveImageUrl = (image) => {
		if (!image) return '';
		if (typeof image === 'string') return getCloudinaryUrl(image, { transforms: '' });
		if (typeof image === 'object') {
			// Use public_id if exists first
			if (image.public_id) return getCloudinaryUrl(image.public_id, { transforms: '' });
			if (image.url) return image.url;
		}
		return '';
	};

	return vendors.map((vendor) => ({
		...vendor,
		profileImageUrl: resolveImageUrl(vendor.images?.profileImage)
			? getCloudinaryUrl(resolveImageUrl(vendor.images.profileImage), {
				transforms: 'w_300,h_300,c_fill,q_auto,f_auto',
			})
			: '',
		coverImageUrl: resolveImageUrl(vendor.images?.coverImage)
			? getCloudinaryUrl(resolveImageUrl(vendor.images.coverImage), {
				transforms: 'w_800,h_400,c_fill,q_auto,f_auto',
			})
			: '',
		portfolioUrls:
			Array.isArray(vendor.images?.portfolio)
				? vendor.images.portfolio.map((img) =>
					getCloudinaryUrl(
						typeof img === 'string' ? img : (img.public_id || img.url || ''),
						{ transforms: 'w_400,h_300,c_fill,q_auto,f_auto' }
					)
				)
				: [],
		originalImages: vendor.images,
	}));
};


// ✅ SINGLE API SLICE WITH ALL ENDPOINTS
export const baseApi = createApi({
	reducerPath: 'baseApi',
	baseQuery: baseQueryWithRetry,
	tagTypes: [
		'Auth',
		'User',
		'Vendor',
		'VendorProfile',
		'VendorDashboard',
		'VendorAnalytics',
		'Product',
		'MyProduct',
		'TopProduct',
		'ProductAnalytics',
		'Category',
		'VendorCategory',
		'SelectedCategory',
		'Message',
		'MessageStats',
		'UnreadCount',
		'Review',
		'ReviewStats',
		'Tag',
		'TagStats',
	],

	endpoints: (builder) => ({
		// ============= AUTH ENDPOINTS ===============
		registerWithEmail: builder.mutation({
			queryFn: async (userData, { dispatch }) => {
				try {
					const userCredential = await createUserWithEmailAndPassword(
						auth,
						userData.email,
						userData.password
					);
					const firebaseToken = await userCredential.user.getIdToken();
					const response = await fetch(
						`${import.meta.env.VITE_API_BASE_URL}/auth/register`,
						{
							method: 'POST',
							headers: {
								'Content-Type': 'application/json',
							},
							body: JSON.stringify({
								...userData,
								firebaseToken,
								role: 'vendor',
								authProvider: 'email',
							}),
						}
					);
					const data = await response.json();
					if (data.success) {
						localStorage.setItem('token', data.token);
						localStorage.setItem('user', JSON.stringify(data.user));
						dispatch(
							loginSuccess({
								user: data.user,
								vendor: data.vendor,
								token: data.token,
							})
						);
					}
					return { data };
				} catch (error) {
					return {
						error: {
							status: 'CUSTOM_ERROR',
							data: { message: error.message },
						},
					};
				}
			},
			invalidatesTags: ['Auth'],
		}),

		loginWithEmail: builder.mutation({
			queryFn: async (credentials, { dispatch }) => {
				try {
					const userCredential = await signInWithEmailAndPassword(
						auth,
						credentials.email,
						credentials.password
					);
					const firebaseToken = await userCredential.user.getIdToken();
					const response = await fetch(
						`${import.meta.env.VITE_API_BASE_URL}/auth/login`,
						{
							method: 'POST',
							headers: {
								'Content-Type': 'application/json',
							},
							body: JSON.stringify({
								email: credentials.email,
								firebaseToken,
							}),
						}
					);
					const data = await response.json();
					if (data.success) {
						localStorage.setItem('token', data.token);
						localStorage.setItem('user', JSON.stringify(data.user));
						dispatch(
							loginSuccess({
								user: data.user,
								vendor: data.vendor,
								token: data.token,
							})
						);
					}
					return { data };
				} catch (error) {
					return {
						error: {
							status: 'CUSTOM_ERROR',
							data: { message: error.message },
						},
					};
				}
			},
			invalidatesTags: ['Auth'],
		}),

		registerWithGoogle: builder.mutation({
			queryFn: async (_, { dispatch }) => {
				try {
					const result = await signInWithPopup(auth, googleProvider);
					const firebaseToken = await result.user.getIdToken();
					const response = await fetch(
						`${import.meta.env.VITE_API_BASE_URL}/auth/register`,
						{
							method: 'POST',
							headers: {
								'Content-Type': 'application/json',
							},
							body: JSON.stringify({
								name: result.user.displayName || 'Google User',
								email: result.user.email,
								phone: null,
								firebaseToken,
								role: 'vendor',
								authProvider: 'google',
							}),
						}
					);
					const data = await response.json();
					if (data.success) {
						localStorage.setItem('token', data.token);
						localStorage.setItem('user', JSON.stringify(data.user));
						dispatch(
							loginSuccess({
								user: data.user,
								vendor: data.vendor,
								token: data.token,
							})
						);
					}
					return { data };
				} catch (error) {
					return {
						error: {
							status: 'CUSTOM_ERROR',
							data: { message: error.message },
						},
					};
				}
			},
			invalidatesTags: ['Auth'],
		}),

		loginWithGoogle: builder.mutation({
			queryFn: async (_, { dispatch }) => {
				try {
					const result = await signInWithPopup(auth, googleProvider);
					const firebaseToken = await result.user.getIdToken();
					const response = await fetch(
						`${import.meta.env.VITE_API_BASE_URL}/auth/login`,
						{
							method: 'POST',
							headers: {
								'Content-Type': 'application/json',
							},
							body: JSON.stringify({
								email: result.user.email,
								firebaseToken,
							}),
						}
					);
					const data = await response.json();
					if (data.success) {
						localStorage.setItem('token', data.token);
						localStorage.setItem('user', JSON.stringify(data.user));
						dispatch(
							loginSuccess({
								user: data.user,
								vendor: data.vendor,
								token: data.token,
							})
						);
					}
					return { data };
				} catch (error) {
					return {
						error: {
							status: 'CUSTOM_ERROR',
							data: { message: error.message },
						},
					};
				}
			},
			invalidatesTags: ['Auth'],
		}),

		logout: builder.mutation({
			queryFn: async (_, { dispatch }) => {
				try {
					await signOut(auth);
					localStorage.removeItem('token');
					localStorage.removeItem('user');
					localStorage.removeItem('vendorData');
					dispatch(logoutAction());
					return { data: { success: true } };
				} catch (error) {
					return {
						error: {
							status: 'CUSTOM_ERROR',
							data: { message: error.message },
						},
					};
				}
			},
			invalidatesTags: ['Auth'],
		}),

		validateSession: builder.query({
			query: () => '/auth/validate',
			providesTags: ['Auth'],
		}),

		// ============= VENDOR ENDPOINTS =============
		getAllVendors: builder.query({
			query: (filters = {}) => {
				const queryParams = new URLSearchParams();
				Object.entries(filters).forEach(([key, value]) => {
					if (value !== null && value !== undefined && value !== '') {
						queryParams.append(key, value);
					}
				});
				return `/vendors${queryParams.toString() ? '?' + queryParams.toString() : ''
					}`;
			},
			transformResponse: (response) => {
				if (response.data?.vendors) {
					response.data.vendors = processVendorsWithImages(
						response.data.vendors
					);
				}
				return response;
			},
			providesTags: ['Vendor'],
		}),

		getVendorById: builder.query({
			query: (id) => `/vendors/${id}`,
			transformResponse: (response) => {
				if (response.data?.vendor) {
					const processedVendors = processVendorsWithImages([
						response.data.vendor,
					]);
					response.data.vendor = processedVendors[0];
				}
				return response;
			},
			providesTags: (result, error, id) => [{ type: 'Vendor', id }],
		}),

		getVendorProfile: builder.query({
			query: () => '/vendors/profile',
			transformResponse: (response) => {
				if (response.data?.vendor) {
					const processedVendors = processVendorsWithImages([
						response.data.vendor,
					]);
					response.data.vendor = processedVendors[0];
				}
				return response;
			},
			providesTags: ['VendorProfile'],
		}),

		// baseApi.js - updateVendorProfile mutation
		updateVendorProfile: builder.mutation({
			query: ({ profileData, images = {} }) => {
				const formData = new FormData();

				// ✅ FIXED: Handle nested objects properly
				Object.entries(profileData).forEach(([key, value]) => {
					if (value !== null && value !== undefined) {
						if (key === 'location' && typeof value === 'object') {
							// Handle location object specially
							Object.entries(value).forEach(([subKey, subValue]) => {
								if (
									subValue !== null &&
									subValue !== undefined &&
									subValue !== ''
								) {
									formData.append(`location.${subKey}`, subValue);
								}
							});
						} else if (Array.isArray(value)) {
							// Handle arrays as comma-separated strings
							formData.append(key, value.join(', '));
						} else {
							formData.append(key, value);
						}
					}
				});

				// Handle image files
				if (images.profileImage)
					formData.append('profileImage', images.profileImage);
				if (images.coverImage) formData.append('coverImage', images.coverImage);
				if (images.portfolio?.length > 0) {
					Array.from(images.portfolio).forEach((img) => {
						formData.append('portfolio', img);
					});
				}

				return {
					url: '/vendors/profile',
					method: 'PUT',
					body: formData,
				};
			},
			invalidatesTags: ['VendorProfile', 'Vendor'],
		}),

		getVendorDashboard: builder.query({
			query: (period = 'month') => `/vendors/dashboard?period=${period}`,
			providesTags: ['VendorDashboard'],
		}),

		getVendorAnalytics: builder.query({
			query: (period = 'month') => `/vendors/performance?period=${period}`,
			providesTags: ['VendorAnalytics'],
		}),

		searchVendors: builder.query({
			query: (searchParams) => {
				const queryParams = new URLSearchParams();
				Object.entries(searchParams).forEach(([key, value]) => {
					if (value !== null && value !== undefined && value !== '') {
						queryParams.append(key, value);
					}
				});
				return `/vendors?${queryParams.toString()}`;
			},
			transformResponse: (response) => {
				if (response.data?.vendors) {
					response.data.vendors = processVendorsWithImages(
						response.data.vendors
					);
				}
				return response;
			},
			providesTags: ['Vendor'],
		}),

		getRecentActivities: builder.query({
			query: (limit = 20) => `/vendors/recent-activities?limit=${limit}`,
			providesTags: ['VendorDashboard'],
		}),

		getPerformanceMetrics: builder.query({
			query: (period = 'month') => `/vendors/performance?period=${period}`,
			providesTags: ['VendorAnalytics'],
		}),

		validateVendorSession: builder.query({
			query: () => '/vendors/validate-session',
			providesTags: ['VendorProfile'],
		}),

		getVendorPlan: builder.query({
			query: () => '/vendors/plan',
			providesTags: ['VendorProfile'],
		}),

		getAnalyticsData: builder.query({
			query: (period = 'month') => `/vendors/performance?period=${period}`,
			providesTags: ['VendorAnalytics'],
		}),

		getCategoryBreakdown: builder.query({
			query: () => '/categories/breakdown',
			providesTags: ['VendorCategory'],
		}),

		// ============= CATEGORY ENDPOINTS =============
		getAllCategories: builder.query({
			query: (type = null) => `/categories${type ? `?type=${type}` : ''}`,
			providesTags: ['Category'],
		}),

		getCategoryById: builder.query({
			query: (id) => `/categories/${id}`,
			providesTags: (result, error, id) => [{ type: 'Category', id }],
		}),

		getCategoryStats: builder.query({
			query: () => '/categories/stats',
			providesTags: ['Category'],
		}),

		getVendorAvailableCategories: builder.query({
			query: () => '/categories/vendor/available',
			// ✅ FIX: Provide specific category tags
			providesTags: (result) => {
				if (result?.data) {
					return [
						'VendorCategory',
						...result.data.map((category) => ({
							type: 'Category',
							id: category._id || category.id,
						})),
					];
				}
				return ['VendorCategory'];
			},
		}),

		getVendorSelectedCategories: builder.query({
			query: () => '/categories/vendor/selected',
			providesTags: ['SelectedCategory'],
		}),

		updateVendorSelectedCategories: builder.mutation({
			query: (payload) => ({
				url: '/categories/vendor/selected',
				method: 'PUT',
				body: payload,
			}),
			invalidatesTags: [
				'SelectedCategory',
				'VendorCategory',
				'VendorDashboard',
				'VendorProfile',
			],
		}),

		createVendorCategory: builder.mutation({
			query: ({ categoryData, image }) => {
				const formData = new FormData();
				formData.append('title', categoryData.title);
				formData.append('description', categoryData.description);
				formData.append('type', categoryData.type);
				formData.append('isActive', categoryData.isActive);
				if (categoryData.metadata) {
					formData.append('metadata', JSON.stringify(categoryData.metadata));
				}
				if (image) {
					formData.append('image', image);
				}
				return {
					url: '/categories/vendor/create',
					method: 'POST',
					body: formData,
				};
			},
			invalidatesTags: ['VendorCategory', 'Category', 'VendorDashboard'],
		}),
		updateVendorCategory: builder.mutation({
			query: ({ categoryId, categoryData, image }) => {
				const formData = new FormData();
				formData.append('title', categoryData.title);
				formData.append('description', categoryData.description);
				formData.append('type', categoryData.type);
				formData.append('isActive', categoryData.isActive);
				if (categoryData.metadata) {
					formData.append('metadata', JSON.stringify(categoryData.metadata));
				}
				if (image) {
					formData.append('image', image);
				}
				return {
					url: `/categories/vendor/${categoryId}`,
					method: 'PUT',
					body: formData,
				};
			},

			invalidatesTags: (result, error, { categoryId }) => [
				{ type: 'Category', id: categoryId },
				'VendorCategory',
				'MyProduct',
				'Product',
			],
		}),

		deleteVendorCategory: builder.mutation({
			query: (categoryId) => ({
				url: `/categories/vendor/${categoryId}`,
				method: 'DELETE',
			}),
			invalidatesTags: (result, error, categoryId) => [
				{ type: 'Category', id: categoryId },
				'VendorCategory',
				'MyProduct',
				'Product',
			],
		}),

		getParentCategories: builder.query({
			query: () => '/categories/util/dropdown?parentOnly=true',
			providesTags: ['Category'],
		}),

		getMyCategoriesWithStats: builder.query({
			query: () => '/categories/vendor/available',
			transformResponse: (response) => {
				if (response.success && response.data) {
					const categoriesWithStats = response.data.map((category) => ({
						...category,
						productCount: category.products?.length || 0,
						isActive: category.isActive !== false,
						createdDate: category.createdAt
							? new Date(category.createdAt).toLocaleDateString()
							: 'N/A',
					}));
					return {
						...response,
						data: categoriesWithStats,
						stats: {
							total: categoriesWithStats.length,
							platform: categoriesWithStats.filter(
								(cat) => cat.source === 'platform'
							).length,
							vendor: categoriesWithStats.filter(
								(cat) => cat.source === 'vendor'
							).length,
							active: categoriesWithStats.filter((cat) => cat.isActive).length,
							inactive: categoriesWithStats.filter((cat) => !cat.isActive)
								.length,
						},
					};
				}
				return response;
			},
			providesTags: ['VendorCategory'],
		}),

		// ============= PRODUCT ENDPOINTS =============
		getMyProducts: builder.query({
			query: (filters = {}) => {
				const queryParams = new URLSearchParams();
				Object.entries(filters).forEach(([key, value]) => {
					if (value !== null && value !== undefined && value !== '') {
						queryParams.append(key, value);
					}
				});
				return `/products/vendor/my-products?${queryParams.toString()}`;
			},
			transformResponse: (response) => {
				console.log('🔍 Raw API Response:', response);
				if (response.data?.products) {
					response.data.products = processProductsWithImages(
						response.data.products
					);
				}
				return response;
			},
			providesTags: (result) => {
				if (result?.data?.products) {
					return [
						'MyProduct',
						'Product', // ✅ Add general Product tag
						...result.data.products.map((product) => ({
							type: 'Product',
							id: product._id || product.id,
						})),
					];
				}
				return ['MyProduct', 'Product'];
			},
		}),

		getMyTopProducts: builder.query({
			query: ({ metric = 'views', limit = 10 }) =>
				`/products/vendor/top-products?metric=${metric}&limit=${limit}`,
			transformResponse: (response) => {
				if (response.data?.products) {
					response.data.products = processProductsWithImages(
						response.data.products
					);
				}
				return response;
			},
			providesTags: ['TopProduct'],
		}),

		getAllProducts: builder.query({
			query: (filters = {}) => {
				const queryParams = new URLSearchParams();
				Object.entries(filters).forEach(([key, value]) => {
					if (value !== null && value !== undefined && value !== '') {
						queryParams.append(key, value);
					}
				});
				return `/products${queryParams.toString() ? '?' + queryParams.toString() : ''
					}`;
			},
			transformResponse: (response) => {
				if (response.data?.products) {
					response.data.products = processProductsWithImages(
						response.data.products
					);
				}
				return response;
			},
			providesTags: ['Product'],
		}),

		getProductById: builder.query({
			query: (id) => `/products/${id}`,
			transformResponse: (response) => {
				if (response.data?.product) {
					const processedProducts = processProductsWithImages([
						response.data.product,
					]);
					response.data.product = processedProducts[0];
				}
				return response;
			},
			providesTags: (result, error, id) => [{ type: 'Product', id }],
		}),

		// ✅ FIXED: Remove invalid formData option
		createProduct: builder.mutation({
			query: ({ productData, images = {} }) => {
				const formData = new FormData();

				// Append productData fields
				Object.entries(productData).forEach(([key, value]) => {
					if (value !== null && value !== undefined) {
						if (key === 'priceRange' && typeof value === 'object') {
							if (value.min !== undefined) formData.append('priceRange[min]', value.min);
							if (value.max !== undefined) formData.append('priceRange[max]', value.max);
							if (value.currency) formData.append('priceRange[currency]', value.currency);
						} else if (Array.isArray(value)) {
							value.forEach((item, index) => {
								formData.append(`${key}[${index}]`, item);
							});
						} else {
							formData.append(key, value.toString());
						}
					}
				});

				// Append thumbnail
				if (images.thumbnail) {
					formData.append('thumbnail', images.thumbnail);
				}

				// Append gallery (mixed images and videos)
				if (images.gallery && images.gallery.length > 0) {
					Array.from(images.gallery).forEach((file) => {
						formData.append('gallery', file);
					});
				}

				return {
					url: '/products',
					method: 'POST',
					body: formData,
					// Important: do NOT set Content-Type header explicitly; browser will do it
				};
			},
			invalidatesTags: [
				'Product',
				'MyProduct',
				'TopProduct',
				'VendorDashboard',
				'VendorAnalytics',
			],
		}),


		// ✅ FIXED: Remove invalid formData option
		updateProduct: builder.mutation({
			query: ({ id, productData, images = {} }) => {
				const formData = new FormData();
				Object.entries(productData).forEach(([key, value]) => {
					if (value !== null && value !== undefined) {
						if (key === 'priceRange' && typeof value === 'object') {
							formData.append('priceRange.min', value.min);
							formData.append('priceRange.max', value.max);
							if (value.currency) {
								formData.append('priceRange.currency', value.currency);
							}
						} else if (Array.isArray(value)) {
							value.forEach((item, index) => {
								formData.append(`${key}[${index}]`, item);
							});
						} else {
							formData.append(key, value.toString());
						}
					}
				});

				if (images.thumbnail) {
					formData.append('thumbnail', images.thumbnail);
				}
				if (images.gallery && images.gallery.length > 0) {
					Array.from(images.gallery).forEach((img) => {
						formData.append('gallery', img);
					});
				}

				return {
					url: `/products/${id}`,
					method: 'PUT',
					body: formData,
					// ✅ REMOVED: formData: true (invalid option)
				};
			},
			// ✅ ENHANCED: More comprehensive cache invalidation
			invalidatesTags: (result, error, { id }) => [
				{ type: 'Product', id },
				'Product', // ✅ Add general Product tag
				'MyProduct',
				'TopProduct',
				'VendorDashboard',
				'VendorAnalytics',
				'VendorCategory', // ✅ Products contain category info
			],
		}),

		toggleProductStatus: builder.mutation({
			query: ({ id, isActive }) => ({
				url: `/products/${id}/status`,
				method: 'PATCH',
				body: { isActive },
			}),
			// ✅ ENHANCED: More comprehensive cache invalidation
			invalidatesTags: (result, error, { id }) => [
				{ type: 'Product', id },
				'Product', // ✅ Add general Product tag
				'MyProduct',
				'TopProduct',
				'VendorDashboard', // Status changes affect dashboard stats
				'VendorAnalytics',
			],
		}),

		deleteProduct: builder.mutation({
			query: (productId) => ({
				url: `/products/${productId}`,
				method: 'DELETE',
			}),
			// ✅ ENHANCED: More comprehensive cache invalidation
			invalidatesTags: (result, error, productId) => [
				{ type: 'Product', id: productId },
				'Product', // ✅ Add general Product tag
				'MyProduct',
				'TopProduct',
				'VendorDashboard', // Deletion affects counts
				'VendorAnalytics',
				'VendorCategory', // May affect category product counts
			],
		}),

		getProductAnalytics: builder.query({
			query: ({ productId, period = 'month' }) =>
				`/products/${productId}/analytics?period=${period}`,
			providesTags: (result, error, { productId }) => [
				'ProductAnalytics',
				{ type: 'Product', id: productId },
			],
		}),

		bulkUpdateProducts: builder.mutation({
			query: ({ productIds, updateData }) => ({
				url: '/products/bulk-update',
				method: 'PUT',
				body: { productIds, updateData },
			}),
			// ✅ ENHANCED: More comprehensive cache invalidation
			invalidatesTags: (result, error, { productIds }) => [
				'Product', // ✅ Add general Product tag
				'MyProduct',
				'TopProduct',
				'VendorDashboard',
				'VendorAnalytics',
				...productIds.map((id) => ({ type: 'Product', id })),
			],
		}),

		getVendorDashboardStats: builder.query({
			query: () => '/products/vendor/dashboard-stats',
			providesTags: ['ProductAnalytics'],
		}),

		// ============= MESSAGE ENDPOINTS =============
		sendMessage: builder.mutation({
			query: (messageData) => ({
				url: '/messages',
				method: 'POST',
				body: messageData,
			}),
			invalidatesTags: ['Message', 'MessageStats', 'UnreadCount'],
		}),

		getMyMessages: builder.query({
			query: (filters = {}) => {
				const queryParams = new URLSearchParams();
				Object.entries(filters).forEach(([key, value]) => {
					if (value !== null && value !== undefined && value !== '') {
						queryParams.append(key, value);
					}
				});
				return `/messages/vendor/messages?${queryParams.toString()}`;
			},
			providesTags: ['Message'],
		}),

		getUserMessages: builder.query({
			query: ({ page = 1, limit = 10 }) =>
				`/messages/my-messages?page=${page}&limit=${limit}`,
			providesTags: ['Message'],
		}),

		getVendorMessages: builder.query({
			query: ({ page = 1, limit = 10, status = null }) => {
				const queryParams = new URLSearchParams();
				queryParams.append('page', page);
				queryParams.append('limit', limit);
				if (status) queryParams.append('status', status);
				return `/messages/vendor/messages?${queryParams.toString()}`;
			},
			providesTags: ['Message'],
		}),

		getMessageStats: builder.query({
			query: () => '/messages/vendor/stats',
			providesTags: ['MessageStats'],
		}),

		getUnreadCount: builder.query({
			query: () => '/messages/vendor/unread-count',
			providesTags: ['UnreadCount'],
		}),

		markMessageAsRead: builder.mutation({
			query: (messageId) => ({
				url: `/messages/${messageId}/read`,
				method: 'PATCH',
			}),
			invalidatesTags: ['Message', 'MessageStats', 'UnreadCount'],
		}),

		markMultipleAsRead: builder.mutation({
			query: (messageIds) => ({
				url: '/messages/bulk-mark-read',
				method: 'PATCH',
				body: { messageIds },
			}),
			invalidatesTags: ['Message', 'MessageStats', 'UnreadCount'],
		}),

		replyToMessage: builder.mutation({
			query: ({ messageId, replyMessage }) => ({
				url: `/messages/${messageId}/reply`,
				method: 'POST',
				body: { replyMessage },
			}),
			invalidatesTags: ['Message', 'MessageStats'],
		}),

		deleteMessage: builder.mutation({
			query: (messageId) => ({
				url: `/messages/${messageId}`,
				method: 'DELETE',
			}),
			invalidatesTags: ['Message', 'MessageStats', 'UnreadCount'],
		}),

		// ============= REVIEW ENDPOINTS =============
		createReview: builder.mutation({
			query: ({ reviewData, images = null }) => {
				const formData = new FormData();
				Object.entries(reviewData).forEach(([key, value]) => {
					formData.append(key, value);
				});
				if (images?.length > 0) {
					Array.from(images).forEach((image) => {
						formData.append('images', image);
					});
				}
				return {
					url: '/reviews',
					method: 'POST',
					body: formData,
				};
			},
			invalidatesTags: ['Review', 'ReviewStats'],
		}),

		getVendorReviews: builder.query({
			query: ({ vendorId, page = 1, limit = 10 }) =>
				`/reviews/vendor/${vendorId}?page=${page}&limit=${limit}`,
			providesTags: ['Review'],
		}),

		getMyReviews: builder.query({
			query: (filters = {}) => {
				const queryParams = new URLSearchParams();
				Object.entries(filters).forEach(([key, value]) => {
					if (value !== null && value !== undefined && value !== '') {
						queryParams.append(key, value);
					}
				});
				return `/reviews/vendor/my-reviews?${queryParams.toString()}`;
			},
			providesTags: ['Review'],
		}),

		getUserReviews: builder.query({
			query: () => '/reviews/my-reviews',
			providesTags: ['Review'],
		}),

		getReviewStats: builder.query({
			query: () => '/reviews/vendor/stats',
			providesTags: ['ReviewStats'],
		}),

		respondToReview: builder.mutation({
			query: ({ reviewId, response }) => ({
				url: `/reviews/${reviewId}/respond`,
				method: 'POST',
				body: { response },
			}),
			invalidatesTags: ['Review'],
		}),

		updateReview: builder.mutation({
			query: ({ reviewId, reviewData, images = null }) => {
				const formData = new FormData();
				Object.entries(reviewData).forEach(([key, value]) => {
					formData.append(key, value);
				});
				if (images?.length > 0) {
					Array.from(images).forEach((image) => {
						formData.append('images', image);
					});
				}
				return {
					url: `/reviews/${reviewId}`,
					method: 'PUT',
					body: formData,
				};
			},
			invalidatesTags: ['Review', 'ReviewStats'],
		}),

		deleteReview: builder.mutation({
			query: (reviewId) => ({
				url: `/reviews/${reviewId}`,
				method: 'DELETE',
			}),
			invalidatesTags: ['Review', 'ReviewStats'],
		}),

		uploadPortfolioImages: builder.mutation({
			query: ({ images }) => {
				const formData = new FormData();

				// Add portfolio images
				if (images && images.length > 0) {
					Array.from(images).forEach((img) => {
						formData.append('portfolio', img);
					});
				}

				return {
					url: '/vendors/profile/portfolio',
					method: 'POST',
					body: formData,
				};
			},
			invalidatesTags: ['VendorProfile', 'Vendor'],
		}),

		deletePortfolioImage: builder.mutation({
			query: ({ imageUrl }) => ({
				url: '/vendors/profile/portfolio',
				method: 'DELETE',
				body: { imageUrl },
			}),
			invalidatesTags: ['VendorProfile', 'Vendor'],
		}),

		updateVendorImages: builder.mutation({
			query: ({ profileImage, coverImage }) => {
				const formData = new FormData();

				// Add profile image if provided
				if (profileImage) {
					formData.append('profileImage', profileImage);
				}

				// Add cover image if provided
				if (coverImage) {
					formData.append('coverImage', coverImage);
				}

				return {
					url: '/vendors/profile/images',
					method: 'PUT',
					body: formData,
				};
			},
			invalidatesTags: ['VendorProfile', 'Vendor'],
		}),
		getAvailableTags: builder.query({
			query: () => '/vendors/tags',
			providesTags: ['Tag'],
		}),

		// For Vendors - Get popular tags with usage stats
		getPopularTags: builder.query({
			query: () => '/vendors/tags/popular',
			providesTags: ['Tag', 'TagStats'],
		}),

		// For Admins - Get all tags with statistics
		getAllTags: builder.query({
			query: () => '/admin/tags',
			providesTags: ['Tag', 'TagStats'],
		}),

		// For Admins - Add new tag (requires code update)
		addTag: builder.mutation({
			query: ({ tagName }) => ({
				url: '/admin/tags',
				method: 'POST',
				body: { tagName },
			}),
			invalidatesTags: ['Tag', 'TagStats'],
		}),

		// For Admins - Get specific tag statistics
		getTagStats: builder.query({
			query: (tagName) => `/admin/tags/${tagName}/stats`,
			providesTags: (result, error, tagName) => [
				'TagStats',
				{ type: 'Tag', id: tagName },
			],
		}),

		// For Admins - Bulk tag operations (replace/remove)
		bulkTagOperations: builder.mutation({
			query: ({ operation, fromTag, toTag, productIds }) => ({
				url: '/admin/tags/bulk',
				method: 'POST',
				body: { operation, fromTag, toTag, productIds },
			}),
			invalidatesTags: [
				'Tag',
				'TagStats',
				'Product',
				'MyProduct',
				'VendorDashboard',
				'VendorAnalytics',
			],
		}),
		completeVendorRegistration: builder.mutation({
			query: ({ vendorData, images = {} }) => {
				const formData = new FormData();

				// Add vendor data
				Object.entries(vendorData).forEach(([key, value]) => {
					if (value !== null && value !== undefined) {
						if (key === 'location' && typeof value === 'object') {
							Object.entries(value).forEach(([subKey, subValue]) => {
								if (
									subValue !== null &&
									subValue !== undefined &&
									subValue !== ''
								) {
									formData.append(`location.${subKey}`, subValue);
								}
							});
						} else if (Array.isArray(value)) {
							value.forEach((item, index) => {
								formData.append(`${key}[${index}]`, item);
							});
						} else {
							formData.append(key, value);
						}
					}
				});

				// Add images
				if (images.profileImage) {
					formData.append('profileImage', images.profileImage);
				}
				if (images.coverImage) {
					formData.append('coverImage', images.coverImage);
				}

				return {
					url: '/auth/complete-registration',
					method: 'POST',
					body: formData,
				};
			},
			invalidatesTags: ['Auth', 'VendorProfile'],
		}),
	}),
});

export { baseQueryWithRetry };
