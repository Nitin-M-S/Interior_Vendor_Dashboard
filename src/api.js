// src/api.js

import { initializeApp } from 'firebase/app';
import {
	createUserWithEmailAndPassword,
	getAuth,
	GoogleAuthProvider,
	signInWithEmailAndPassword,
	signInWithPopup,
	signOut,
} from 'firebase/auth';
import ProductDetail from './pages/ProductDetail';
const firebaseConfig = {
	apiKey: 'AIzaSyCwtyXKdHiKUqx8MWQkTsO4Y3pDIRQyWco',
	authDomain: 'interiordesign-ee9cf.firebaseapp.com',
	projectId: 'interiordesign-ee9cf',
	storageBucket: 'interiordesign-ee9cf.firebasestorage.app',
	messagingSenderId: '177990601301',
	appId: '1:177990601301:web:ecbe459a5031449eb8e2dc',
	measurementId: 'G-J4M8SENQHL',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Configure Google Provider with enhanced settings
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({
	prompt: 'select_account',
});

// Backend API base URL
const API_BASE_URL =
	import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';

// Cloudinary Configuration
const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_BASE_URL =
	import.meta.env.VITE_CLOUDINARY_BASE_URL || 'https://res.cloudinary.com';

// ====================== RATE LIMITING MANAGEMENT ======================

class RequestQueue {
	constructor() {
		this.queue = [];
		this.processing = false;
		this.requestCount = 0;
		this.lastRequestTime = 0;
		this.minDelay = 100; // Minimum delay between requests
		this.maxRequestsPerSecond = 10;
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

			// Sort by priority (higher priority first)
			this.queue.sort((a, b) => b.priority - a.priority);

			if (!this.processing) {
				this.processQueue();
			}
		});
	}

	async processQueue() {
		if (this.processing || this.queue.length === 0) {
			return;
		}

		this.processing = true;

		while (this.queue.length > 0) {
			const request = this.queue.shift();
			const now = Date.now();

			// Rate limiting: ensure minimum delay between requests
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
				// Handle rate limiting specifically
				if (
					error.message.includes('Rate limited') ||
					error.message.includes('429')
				) {
					console.warn('Rate limited, re-queuing request...');
					// Re-queue with lower priority and delay
					this.queue.unshift({
						...request,
						priority: request.priority - 1,
					});
					// Wait longer before processing next request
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

// ====================== CLOUDINARY HELPERS ======================

export const getCloudinaryUrl = (publicId, options = {}) => {
	if (!publicId) return null;

	// If it's already a full URL, return as is
	if (publicId.startsWith('http')) {
		return publicId;
	}

	// If no cloud name configured, return placeholder
	if (!CLOUDINARY_CLOUD_NAME) {
		console.warn('Cloudinary cloud name not configured');
		return '/placeholder-image.jpg';
	}

	// Default transformations for optimization
	const defaultTransforms = 'w_800,h_600,c_fill,q_auto,f_auto';
	const customTransforms = options.transforms || defaultTransforms;

	return `${CLOUDINARY_BASE_URL}/${CLOUDINARY_CLOUD_NAME}/image/upload/${customTransforms}/${publicId}`;
};

// ✅ FIXED: Don't override backend-processed URLs
const processProductsWithImages = (products) => {
	if (!Array.isArray(products)) return [];
	return products.map((product) => ({
		...product,
		// Use backend-processed imageUrl if available, otherwise generate
		imageUrl:
			product.imageUrl ||
			getCloudinaryUrl(product.thumbnailImage, {
				transforms: 'w_400,h_300,c_fill,q_auto,f_auto',
			}),
		galleryUrls:
			product.galleryUrls ||
			product.galleryImages?.map((img) =>
				getCloudinaryUrl(img, {
					transforms: 'w_400,h_300,c_fill,q_auto,f_auto',
				})
			) ||
			[],
		originalThumbnail: product.thumbnailImage,
		originalGallery: product.galleryImages,
	}));
};

// Process vendors to include proper image URLs
const processVendorsWithImages = (vendors) => {
	if (!Array.isArray(vendors)) return [];

	return vendors.map((vendor) => ({
		...vendor,
		profileImageUrl: getCloudinaryUrl(vendor.images?.profileImage, {
			transforms: 'w_300,h_300,c_fill,q_auto,f_auto',
		}),
		coverImageUrl: getCloudinaryUrl(vendor.images?.coverImage, {
			transforms: 'w_800,h_400,c_fill,q_auto,f_auto',
		}),
		portfolioUrls:
			vendor.images?.portfolio?.map((img) =>
				getCloudinaryUrl(img, {
					transforms: 'w_400,h_300,c_fill,q_auto,f_auto',
				})
			) || [],
		originalImages: vendor.images,
	}));
};

// ====================== ENHANCED API REQUEST FUNCTION ======================

const apiRequest = async (
	endpoint,
	options = {},
	retryCount = 0,
	priority = 0
) => {
	const requestFn = async () => {
		const url = `${API_BASE_URL}${endpoint}`;
		const config = {
			headers: {
				'Content-Type': 'application/json',
				...options.headers,
			},
			...options,
		};

		const token = localStorage.getItem('token');
		if (token) {
			config.headers.Authorization = `Bearer ${token}`;
		}

		const response = await fetch(url, config);

		// Enhanced rate limiting handling
		if (response.status === 429) {
			const retryAfter = response.headers.get('Retry-After') || '5';
			const retryDelay = Math.min(parseInt(retryAfter) * 1000, 30000); // Max 30 seconds

			// Exponential backoff with max 3 retries
			if (retryCount < 3) {
				const backoffDelay = retryDelay * Math.pow(2, retryCount);
				console.warn(
					`Rate limited. Retrying after ${backoffDelay / 1000
					} seconds... (attempt ${retryCount + 1}/3)`
				);

				await new Promise((resolve) => setTimeout(resolve, backoffDelay));
				return apiRequest(endpoint, options, retryCount + 1, priority);
			} else {
				console.error('Max retry attempts reached for rate limiting');
				throw new Error(
					'Service temporarily unavailable. Please try again later.'
				);
			}
		}

		// Handle authentication errors
		if (response.status === 401) {
			console.error('Authentication failed - clearing invalid token');
			localStorage.removeItem('token');
			localStorage.removeItem('user');
			localStorage.removeItem('vendorData');

			// Only redirect if we're not already on login page
			if (!window.location.pathname.includes('/login')) {
				window.location.href = '/login';
			}
			throw new Error('Session expired. Please log in again.');
		}

		if (response.status === 403) {
			throw new Error('Access denied. Insufficient permissions.');
		}

		if (response.status === 404) {
			throw new Error('Resource not found.');
		}

		if (response.status === 500) {
			console.error('Server error on endpoint:', endpoint);
			throw new Error('Server error. Please try again later.');
		}

		// Parse response
		let data;
		const contentType = response.headers.get('Content-Type');
		if (contentType && contentType.includes('application/json')) {
			data = await response.json();
		} else {
			const text = await response.text();
			data = { message: text, success: false };
		}

		if (!response.ok) {
			throw new Error(
				data.message || `HTTP ${response.status}: ${response.statusText}`
			);
		}

		return data;
	};

	// Use request queue for rate limiting
	return requestQueue.addRequest(requestFn, priority);
};

// Debug authentication function
export const debugAuth = () => {
	const token = localStorage.getItem('token');
	const user = localStorage.getItem('user');
	console.log('🔍 Auth Debug:');
	console.log('Token exists:', !!token);
	console.log('Token length:', token?.length || 0);
	console.log('User data:', user ? JSON.parse(user) : null);
	console.log('Token preview:', token?.substring(0, 20) + '...');
	return { token, user: user ? JSON.parse(user) : null };
};

// ====================== AUTHENTICATION API ======================
export const authAPI = {
	// Email/Password Registration
	register: async (userData) => {
		try {
			console.log('Starting email registration...');
			// Create user with Firebase
			const userCredential = await createUserWithEmailAndPassword(
				auth,
				userData.email,
				userData.password
			);
			const firebaseToken = await userCredential.user.getIdToken();

			// Register with backend
			const response = await apiRequest(
				'/auth/register',
				{
					method: 'POST',
					body: JSON.stringify({
						...userData,
						firebaseToken,
						role: 'vendor', // Set as vendor for vendor dashboard
						authProvider: 'email',
					}),
				},
				0,
				5
			); // High priority

			if (response.success) {
				localStorage.setItem('token', response.token);
				localStorage.setItem('user', JSON.stringify(response.user));
				vendorUtils.cacheVendorData(response.user);
			}

			return response;
		} catch (error) {
			console.error('Registration error:', error);
			throw error;
		}
	},

	// Email/Password Login
	login: async (credentials) => {
		try {
			console.log('Starting email login...');
			// Sign in with Firebase
			const userCredential = await signInWithEmailAndPassword(
				auth,
				credentials.email,
				credentials.password
			);
			const firebaseToken = await userCredential.user.getIdToken();

			// Login with backend
			const response = await apiRequest(
				'/auth/login',
				{
					method: 'POST',
					body: JSON.stringify({
						email: credentials.email,
						firebaseToken,
					}),
				},
				0,
				5
			); // High priority

			if (response.success) {
				localStorage.setItem('token', response.token);
				localStorage.setItem('user', JSON.stringify(response.user));
				vendorUtils.cacheVendorData(response.user);
			}

			return response;
		} catch (error) {
			console.error('Login error:', error);
			throw error;
		}
	},

	// Google OAuth Registration
	registerWithGoogle: async () => {
		try {
			console.log('Starting Google registration...');
			const result = await signInWithPopup(auth, googleProvider);
			const firebaseToken = await result.user.getIdToken();

			// Register with backend
			const response = await apiRequest(
				'/auth/register',
				{
					method: 'POST',
					body: JSON.stringify({
						name: result.user.displayName || 'Google User',
						email: result.user.email,
						phone: null, // OAuth users don't provide phone numbers
						firebaseToken,
						role: 'vendor', // Set as vendor for vendor dashboard
						authProvider: 'google',
					}),
				},
				0,
				5
			); // High priority

			if (response.success) {
				localStorage.setItem('token', response.token);
				localStorage.setItem('user', JSON.stringify(response.user));
				vendorUtils.cacheVendorData(response.user);
			}

			return response;
		} catch (error) {
			console.error('Google registration error:', error);
			// If user already exists, try login instead
			if (error.message.includes('already exists')) {
				console.log('User exists, attempting login...');
				return await this.loginWithGoogle();
			}
			throw error;
		}
	},

	// Google OAuth Login
	loginWithGoogle: async () => {
		try {
			console.log('Starting Google login...');
			const result = await signInWithPopup(auth, googleProvider);
			const firebaseToken = await result.user.getIdToken();

			// Login with existing user
			const response = await apiRequest(
				'/auth/login',
				{
					method: 'POST',
					body: JSON.stringify({
						email: result.user.email,
						firebaseToken,
					}),
				},
				0,
				5
			); // High priority

			if (response.success) {
				localStorage.setItem('token', response.token);
				localStorage.setItem('user', JSON.stringify(response.user));
				vendorUtils.cacheVendorData(response.user);
			}

			return response;
		} catch (error) {
			console.error('Google login error:', error);
			// If user not found, try registration instead
			if (
				error.message.includes('not found') ||
				error.message.includes('needsRegistration')
			) {
				console.log('User not found, attempting registration...');
				return await this.registerWithGoogle();
			}
			throw error;
		}
	},

	// Logout
	logout: async () => {
		try {
			await signOut(auth);
			localStorage.removeItem('token');
			localStorage.removeItem('user');
			vendorUtils.clearVendorCache();
		} catch (error) {
			console.error('Logout error:', error);
			throw error;
		}
	},

	getCurrentUser: () => {
		const user = localStorage.getItem('user');
		return user ? JSON.parse(user) : null;
	},

	isAuthenticated: () => {
		return !!localStorage.getItem('token');
	},
};

// ====================== VENDORS API ======================
export const vendorsAPI = {
	// Get all vendors with filtering
	getAllVendors: async (filters = {}) => {
		try {
			const queryParams = new URLSearchParams();
			if (filters.page) queryParams.append('page', filters.page);
			if (filters.limit) queryParams.append('limit', filters.limit);
			if (filters.category) queryParams.append('category', filters.category);
			if (filters.city) queryParams.append('city', filters.city);
			if (filters.state) queryParams.append('state', filters.state);
			if (filters.professionType)
				queryParams.append('professionType', filters.professionType);
			if (filters.budgetLevel)
				queryParams.append('budgetLevel', filters.budgetLevel);
			if (filters.rating) queryParams.append('rating', filters.rating);
			if (filters.search) queryParams.append('search', filters.search);

			const endpoint = `/vendors${queryParams.toString() ? '?' + queryParams.toString() : ''
				}`;
			const response = await apiRequest(endpoint, {}, 0, 2); // Medium priority

			if (response.data?.vendors && Array.isArray(response.data.vendors)) {
				response.data.vendors = processVendorsWithImages(response.data.vendors);
			}

			return response;
		} catch (error) {
			console.error('Get vendors error:', error);
			throw error;
		}
	},

	// Get single vendor by ID
	getVendorById: async (id) => {
		try {
			const response = await apiRequest(`/vendors/${id}`, {}, 0, 3); // Medium priority

			if (response.data?.vendor) {
				const processedVendors = processVendorsWithImages([
					response.data.vendor,
				]);
				response.data.vendor = processedVendors[0];
			}

			return response;
		} catch (error) {
			console.error('Get vendor error:', error);
			throw error;
		}
	},

	// Get current vendor's profile
	getVendorProfile: async () => {
		try {
			const response = await apiRequest('/vendors/profile', {}, 0, 4); // High priority

			if (response.data?.vendor) {
				const processedVendors = processVendorsWithImages([
					response.data.vendor,
				]);
				response.data.vendor = processedVendors[0];
			}

			return response;
		} catch (error) {
			console.error('Get vendor profile error:', error);
			throw error;
		}
	},

	// Update current vendor's profile
	updateMyProfile: async (profileData, images = {}) => {
		try {
			const formData = new FormData();

			// Add profile data
			Object.keys(profileData).forEach((key) => {
				if (profileData[key] !== null && profileData[key] !== undefined) {
					formData.append(key, profileData[key]);
				}
			});

			// Add images
			if (images.profileImage)
				formData.append('profileImage', images.profileImage);
			if (images.coverImage) formData.append('coverImage', images.coverImage);
			if (images.portfolio && images.portfolio.length > 0) {
				Array.from(images.portfolio).forEach((img) => {
					formData.append('portfolio', img);
				});
			}

			const response = await apiRequest(
				'/vendors/profile',
				{
					method: 'PUT',
					body: formData,
					headers: {}, // Let browser set Content-Type for FormData
				},
				0,
				4
			); // High priority

			return response;
		} catch (error) {
			console.error('Update vendor profile error:', error);
			throw error;
		}
	},

	// Get vendor dashboard stats
	getVendorDashboard: async () => {
		try {
			const response = await apiRequest('/vendors/dashboard/stats', {}, 0, 2); // Medium priority
			return response;
		} catch (error) {
			console.error('Get vendor dashboard error:', error);
			throw error;
		}
	},

	// Get vendor analytics
	getMyAnalytics: async (period = 'month') => {
		try {
			const response = await apiRequest(
				`/vendors/analytics?period=${period}`,
				{},
				0,
				1
			); // Low priority
			return response;
		} catch (error) {
			console.error('Get vendor analytics error:', error);
			throw error;
		}
	},

	searchVendors: async (searchParams) => {
		try {
			const queryParams = new URLSearchParams();
			Object.entries(searchParams).forEach(([key, value]) => {
				if (value !== null && value !== undefined && value !== '') {
					queryParams.append(key, value);
				}
			});

			const response = await apiRequest(
				`/vendors?${queryParams.toString()}`,
				{},
				0,
				2
			);

			if (response.data?.vendors && Array.isArray(response.data.vendors)) {
				response.data.vendors = processVendorsWithImages(response.data.vendors);
			}

			return response;
		} catch (error) {
			console.error('Search vendors error:', error);
			throw error;
		}
	},
};

// ====================== CATEGORIES API ======================
export const categoryAPI = {
	// Client-facing categories (unchanged)
	getAllCategories: async (type = null) => {
		try {
			const queryParam = type ? `?type=${type}` : '';
			const response = await apiRequest(`/categories${queryParam}`, {}, 0, 2);

			return response;
		} catch (error) {
			console.error('Get categories error:', error);
			throw error;
		}
	},

	getCategoryById: async (id) => {
		try {
			const response = await apiRequest(`/categories/${id}`, {}, 0, 2);
			return response;
		} catch (error) {
			console.error('Get category error:', error);
			throw error;
		}
	},

	getCategoryStats: async () => {
		try {
			const response = await apiRequest('/categories/stats', {}, 0, 1);
			return response;
		} catch (error) {
			console.error('Get category stats error:', error);
			throw error;
		}
	},

	// ✅ NEW: Vendor Category Management Functions

	// Get all available categories for vendor (platform + their own)
	getVendorAvailableCategories: async () => {
		try {
			const response = await apiRequest(
				'/categories/vendor/available',
				{},
				0,
				3
			);
			return response;
		} catch (error) {
			console.error('Get vendor available categories error:', error);
			throw error;
		}
	},

	// Get vendor's selected categories
	getVendorSelectedCategories: async () => {
		try {
			const response = await apiRequest(
				'/categories/vendor/selected',
				{},
				0,
				3
			);
			return response;
		} catch (error) {
			console.error('Get vendor selected categories error:', error);
			throw error;
		}
	},

	// Update vendor's selected categories
	updateVendorSelectedCategories: async (selectedCategories) => {
		try {
			const response = await apiRequest(
				'/categories/vendor/selected',
				{
					method: 'PUT',
					body: JSON.stringify({ selectedCategories }),
				},
				0,
				4
			);
			return response;
		} catch (error) {
			console.error('Update vendor selected categories error:', error);
			throw error;
		}
	},

	// Create vendor-specific category
	createVendorCategory: async (categoryData, image) => {
		try {
			if (!categoryData.title || !categoryData.description) {
				throw new Error('Title and description are required');
			}

			const formData = new FormData();
			Object.keys(categoryData).forEach((key) => {
				if (categoryData[key] !== null && categoryData[key] !== undefined) {
					formData.append(key, categoryData[key]);
				}
			});

			if (image) {
				formData.append('image', image);
			}

			const response = await apiRequest(
				'/categories/vendor/create',
				{
					method: 'POST',
					body: formData,
					headers: {},
				},
				0,
				4
			);

			return response;
		} catch (error) {
			console.error('Create vendor category error:', error);
			throw error;
		}
	},

	// Update vendor's own category
	updateVendorCategory: async (categoryId, categoryData, image) => {
		try {
			const formData = new FormData();

			Object.keys(categoryData).forEach((key) => {
				if (categoryData[key] !== null && categoryData[key] !== undefined) {
					formData.append(key, categoryData[key]);
				}
			});

			if (image) {
				formData.append('image', image);
			}

			const response = await apiRequest(
				`/categories/vendor/${categoryId}`,
				{
					method: 'PUT',
					body: formData,
					headers: {},
				},
				0,
				4
			);

			return response;
		} catch (error) {
			console.error('Update vendor category error:', error);
			throw error;
		}
	},

	// Delete vendor's own category
	deleteVendorCategory: async (categoryId) => {
		try {
			const response = await apiRequest(
				`/categories/vendor/${categoryId}`,
				{
					method: 'DELETE',
				},
				0,
				4
			);
			return response;
		} catch (error) {
			console.error('Delete vendor category error:', error);
			throw error;
		}
	},

	// ✅ COMPATIBILITY: Keep old function names for backward compatibility
	getMyCategoriesWithStats: async () => {
		try {
			const response = await apiRequest(
				'/categories/vendor/available',
				{},
				0,
				3
			);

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
						vendor: categoriesWithStats.filter((cat) => cat.source === 'vendor')
							.length,
						active: categoriesWithStats.filter((cat) => cat.isActive).length,
						inactive: categoriesWithStats.filter((cat) => !cat.isActive).length,
					},
				};
			}

			return response;
		} catch (error) {
			console.error('Get my categories with stats error:', error);
			throw error;
		}
	},

	// Alias for backward compatibility
	getMyCategories: async () => {
		return await categoryAPI.getVendorAvailableCategories();
	},

	// Alias for backward compatibility
	createMyCategory: async (categoryData, image) => {
		return await categoryAPI.createVendorCategory(categoryData, image);
	},

	// Alias for backward compatibility
	updateMyCategory: async (categoryId, categoryData, image) => {
		return await categoryAPI.updateVendorCategory(
			categoryId,
			categoryData,
			image
		);
	},

	// Alias for backward compatibility
	deleteMyCategory: async (categoryId) => {
		return await categoryAPI.deleteVendorCategory(categoryId);
	},

	// Utility functions
	getParentCategories: async () => {
		try {
			const response = await apiRequest(
				'/categories/util/dropdown?parentOnly=true',
				{},
				0,
				2
			);
			return response;
		} catch (error) {
			console.error('Get parent categories error:', error);
			throw error;
		}
	},
};

// ====================== PRODUCTS API ======================
export const productsAPI = {
	// Get vendor's products with filtering
	getMyProducts: async (filters = {}) => {
		try {
			const queryParams = new URLSearchParams();

			if (filters.category) queryParams.append('category', filters.category);
			if (filters.status) queryParams.append('status', filters.status);
			if (filters.page) queryParams.append('page', filters.page);
			if (filters.limit) queryParams.append('limit', filters.limit);
			if (filters.sort) queryParams.append('sort', filters.sort);
			if (filters.order) queryParams.append('order', filters.order);
			if (filters.search) queryParams.append('search', filters.search);

			const response = await apiRequest(
				`/products/vendor/my-products?${queryParams.toString()}`,
				{},
				0,
				3 // High priority
			);

			if (response.data?.products) {
				response.data.products = processProductsWithImages(
					response.data.products
				);
			}

			return response;
		} catch (error) {
			console.error('Get my products error:', error);
			throw error;
		}
	},

	// Get vendor's top products
	getMyTopProducts: async (metric = 'views', limit = 10) => {
		try {
			const response = await apiRequest(
				`/products/vendor/top-products?metric=${metric}&limit=${limit}`,
				{},
				0,
				2 // Medium priority
			);

			if (response.data?.products) {
				response.data.products = processProductsWithImages(
					response.data.products
				);
			}

			return response;
		} catch (error) {
			console.error('Get my top products error:', error);
			throw error;
		}
	},

	// Get all products (public)
	getAllProducts: async (filters = {}) => {
		try {
			const queryParams = new URLSearchParams();
			if (filters.category) queryParams.append('category', filters.category);
			if (filters.minPrice) queryParams.append('minPrice', filters.minPrice);
			if (filters.maxPrice) queryParams.append('maxPrice', filters.maxPrice);
			if (filters.vendor) queryParams.append('vendor', filters.vendor);
			if (filters.search) queryParams.append('search', filters.search);
			if (filters.page) queryParams.append('page', filters.page);
			if (filters.limit) queryParams.append('limit', filters.limit);

			const endpoint = `/products${queryParams.toString() ? '?' + queryParams.toString() : ''
				}`;
			const response = await apiRequest(endpoint, {}, 0, 2);

			if (response.data?.products) {
				response.data.products = processProductsWithImages(
					response.data.products
				);
			}

			return response;
		} catch (error) {
			console.error('Get products error:', error);
			throw error;
		}
	},

	// Get single product
	getProductById: async (id) => {
		try {
			const response = await apiRequest(`/products/${id}`, {}, 0, 2);

			if (response.data?.product) {
				const processedProducts = processProductsWithImages([
					response.data.product,
				]);
				response.data.product = processedProducts[0];
			}

			return response;
		} catch (error) {
			console.error('Get product error:', error);
			throw error;
		}
	},

	// Create product with images
	createMyProduct: async (productData, images = {}) => {
		try {
			const formData = new FormData();

			// Add product data
			Object.keys(productData).forEach((key) => {
				if (productData[key] !== null && productData[key] !== undefined) {
					formData.append(key, productData[key]);
				}
			});

			// Add images
			if (images.thumbnail) formData.append('thumbnail', images.thumbnail);
			if (images.gallery && images.gallery.length > 0) {
				Array.from(images.gallery).forEach((img) => {
					formData.append('gallery', img);
				});
			}

			const response = await apiRequest(
				'/products',
				{
					method: 'POST',
					body: formData,
					headers: {},
				},
				0,
				3
			);

			return response;
		} catch (error) {
			console.error('Create product error:', error);
			throw error;
		}
	},

	// Update product with images
	updateMyProduct: async (productId, productData, images = {}) => {
		try {
			const formData = new FormData();

			// Add product data
			Object.keys(productData).forEach((key) => {
				if (productData[key] !== null && productData[key] !== undefined) {
					formData.append(key, productData[key]);
				}
			});

			// Add new images
			if (images.thumbnail) formData.append('thumbnail', images.thumbnail);
			if (images.gallery && images.gallery.length > 0) {
				Array.from(images.gallery).forEach((img) => {
					formData.append('gallery', img);
				});
			}

			// Add images to remove
			if (images.removeImages && images.removeImages.length > 0) {
				formData.append('removeImages', JSON.stringify(images.removeImages));
			}

			const response = await apiRequest(
				`/products/${productId}`,
				{
					method: 'PUT',
					body: formData,
					headers: {},
				},
				0,
				3
			);

			return response;
		} catch (error) {
			console.error('Update product error:', error);
			throw error;
		}
	},

	// Toggle product status
	toggleMyProductStatus: async (productId, isActive) => {
		try {
			const response = await apiRequest(
				`/products/${productId}/toggle-status`,
				{
					method: 'PATCH',
					body: JSON.stringify({ isActive }),
				},
				0,
				3
			);
			return response;
		} catch (error) {
			console.error('Toggle product status error:', error);
			throw error;
		}
	},

	// Delete product
	deleteProduct: async (productId) => {
		try {
			const response = await apiRequest(
				`/products/${productId}`,
				{
					method: 'DELETE',
				},
				0,
				3
			);
			return response;
		} catch (error) {
			console.error('Delete product error:', error);
			throw error;
		}
	},

	// Get product analytics
	getMyProductAnalytics: async (productId, period = 'month') => {
		try {
			const response = await apiRequest(
				`/products/${productId}/analytics?period=${period}`,
				{},
				0,
				1
			);
			return response;
		} catch (error) {
			console.error('Get product analytics error:', error);
			throw error;
		}
	},

	// Bulk operations
	bulkUpdateMyProducts: async (productIds, updateData) => {
		try {
			const response = await apiRequest(
				'/products/bulk-update',
				{
					method: 'PUT',
					body: JSON.stringify({ productIds, updateData }),
				},
				0,
				2
			);
			return response;
		} catch (error) {
			console.error('Bulk update products error:', error);
			throw error;
		}
	},

	// Get vendor dashboard stats
	getVendorDashboardStats: async () => {
		try {
			const response = await apiRequest(
				'/products/vendor/dashboard-stats',
				{},
				0,
				2
			);
			return response;
		} catch (error) {
			console.error('Get vendor dashboard stats error:', error);
			throw error;
		}
	},
};
// ====================== MESSAGES API ======================
export const messagesAPI = {
	// Send message
	sendMessage: async (messageData) => {
		try {
			console.log('Sending message with data:', messageData);
			const response = await apiRequest(
				'/messages',
				{
					method: 'POST',
					body: JSON.stringify(messageData),
				},
				0,
				4
			); // High priority

			console.log('Message sent successfully:', response);
			return response;
		} catch (error) {
			console.error('Send message error:', error);
			throw error;
		}
	},

	// Get vendor's messages with filtering
	getMyMessages: async (filters = {}) => {
		try {
			const queryParams = new URLSearchParams();

			if (filters.status) queryParams.append('status', filters.status);
			if (filters.page) queryParams.append('page', filters.page);
			if (filters.limit) queryParams.append('limit', filters.limit);
			if (filters.search) queryParams.append('search', filters.search);
			if (filters.productId) queryParams.append('productId', filters.productId);

			const response = await apiRequest(
				`/messages/vendor/messages?${queryParams.toString()}`,
				{},
				0,
				3
			);

			return response;
		} catch (error) {
			console.error('Get my messages error:', error);
			throw error;
		}
	},

	// Get user's sent messages
	getUserMessages: async (page = 1, limit = 10) => {
		try {
			const response = await apiRequest(
				`/messages/my-messages?page=${page}&limit=${limit}`,
				{},
				0,
				2
			);
			return response;
		} catch (error) {
			console.error('Get user messages error:', error);
			throw error;
		}
	},

	// Get vendor's received messages
	getVendorMessages: async (page = 1, limit = 10, status = null) => {
		try {
			const queryParams = new URLSearchParams();
			queryParams.append('page', page);
			queryParams.append('limit', limit);
			if (status) queryParams.append('status', status);

			const response = await apiRequest(
				`/messages/vendor/messages?${queryParams.toString()}`,
				{},
				0,
				3
			);
			return response;
		} catch (error) {
			console.error('Get vendor messages error:', error);
			throw error;
		}
	},

	// Get message statistics
	getMyMessageStats: async () => {
		try {
			const response = await apiRequest('/messages/vendor/stats', {}, 0, 1);
			return response;
		} catch (error) {
			console.error('Get message stats error:', error);
			throw error;
		}
	},

	// Get unread count
	getUnreadCount: async () => {
		try {
			const response = await apiRequest(
				'/messages/vendor/unread-count',
				{},
				0,
				3
			);
			return response;
		} catch (error) {
			console.error('Get unread count error:', error);
			throw error;
		}
	},

	// Mark message as read
	markMessageAsRead: async (messageId) => {
		try {
			const response = await apiRequest(
				`/messages/${messageId}/read`,
				{
					method: 'PATCH',
				},
				0,
				3
			);
			return response;
		} catch (error) {
			console.error('Mark message as read error:', error);
			throw error;
		}
	},

	// Mark multiple messages as read
	markMultipleAsRead: async (messageIds) => {
		try {
			const response = await apiRequest(
				'/messages/bulk-mark-read',
				{
					method: 'PATCH',
					body: JSON.stringify({ messageIds }),
				},
				0,
				2
			);
			return response;
		} catch (error) {
			console.error('Mark multiple messages as read error:', error);
			throw error;
		}
	},

	// Reply to message
	replyToMessage: async (messageId, replyMessage) => {
		try {
			const response = await apiRequest(
				`/messages/${messageId}/reply`,
				{
					method: 'POST',
					body: JSON.stringify({ replyMessage }),
				},
				0,
				3
			);
			return response;
		} catch (error) {
			console.error('Reply to message error:', error);
			throw error;
		}
	},
	deleteMessage: async (messageId) => {
		try {
			const response = await apiRequest(
				`/messages/${messageId}`,
				{
					method: 'DELETE',
				},
				0,
				2
			);
			return response;
		} catch (error) {
			console.error('Delete message error:', error);
			throw error;
		}
	},
};

// ====================== REVIEWS API ======================

export const reviewsAPI = {
	// Create review with images
	createReview: async (reviewData, images = null) => {
		try {
			const formData = new FormData();

			// Add review data
			Object.keys(reviewData).forEach((key) => {
				formData.append(key, reviewData[key]);
			});

			// Add images if provided
			if (images && images.length > 0) {
				Array.from(images).forEach((image) => {
					formData.append('images', image);
				});
			}

			const response = await apiRequest(
				'/reviews',
				{
					method: 'POST',
					body: formData,
					headers: {},
				},
				0,
				3
			);

			return response;
		} catch (error) {
			console.error('Create review error:', error);
			throw error;
		}
	},

	// Get reviews for a vendor
	getVendorReviews: async (vendorId, page = 1, limit = 10) => {
		try {
			const response = await apiRequest(
				`/reviews/vendor/${vendorId}?page=${page}&limit=${limit}`,
				{},
				0,
				2
			);
			return response;
		} catch (error) {
			console.error('Get vendor reviews error:', error);
			throw error;
		}
	},

	// Get vendor's received reviews
	getMyReviews: async (filters = {}) => {
		try {
			const queryParams = new URLSearchParams();

			if (filters.status) queryParams.append('status', filters.status);
			if (filters.rating) queryParams.append('rating', filters.rating);
			if (filters.page) queryParams.append('page', filters.page);
			if (filters.limit) queryParams.append('limit', filters.limit);
			if (filters.productId) queryParams.append('productId', filters.productId);

			const response = await apiRequest(
				`/reviews/vendor/my-reviews?${queryParams.toString()}`,
				{},
				0,
				2
			);

			return response;
		} catch (error) {
			console.error('Get my reviews error:', error);
			throw error;
		}
	},

	// Get user's reviews
	getUserReviews: async () => {
		try {
			const response = await apiRequest('/reviews/my-reviews', {}, 0, 2);
			return response;
		} catch (error) {
			console.error('Get user reviews error:', error);
			throw error;
		}
	},

	// Get review statistics
	getMyReviewStats: async () => {
		try {
			const response = await apiRequest('/reviews/vendor/stats', {}, 0, 1);
			return response;
		} catch (error) {
			console.error('Get review stats error:', error);
			throw error;
		}
	},

	// Respond to review
	respondToReview: async (reviewId, response) => {
		try {
			const apiResponse = await apiRequest(
				`/reviews/${reviewId}/respond`,
				{
					method: 'POST',
					body: JSON.stringify({ response }),
				},
				0,
				3
			);
			return apiResponse;
		} catch (error) {
			console.error('Respond to review error:', error);
			throw error;
		}
	},

	// Update review
	updateReview: async (reviewId, reviewData, images = null) => {
		try {
			const formData = new FormData();

			// Add review data
			Object.keys(reviewData).forEach((key) => {
				formData.append(key, reviewData[key]);
			});

			// Add images if provided
			if (images && images.length > 0) {
				Array.from(images).forEach((image) => {
					formData.append('images', image);
				});
			}

			const response = await apiRequest(
				`/reviews/${reviewId}`,
				{
					method: 'PUT',
					body: formData,
					headers: {},
				},
				0,
				3
			);

			return response;
		} catch (error) {
			console.error('Update review error:', error);
			throw error;
		}
	},

	// Delete review
	deleteReview: async (reviewId) => {
		try {
			const response = await apiRequest(
				`/reviews/${reviewId}`,
				{
					method: 'DELETE',
				},
				0,
				2
			);
			return response;
		} catch (error) {
			console.error('Delete review error:', error);
			throw error;
		}
	},
};
// ====================== DASHBOARD API ======================
export const dashboardAPI = {
	// Get vendor dashboard
	getVendorDashboard: async (period = 'month') => {
		try {
			const response = await apiRequest(
				`/vendors/dashboard?period=${period}`,
				{},
				0,
				2
			);
			return response;
		} catch (error) {
			console.error('Get vendor dashboard error:', error);
			throw error;
		}
	},

	// Get recent activities
	getRecentActivities: async (limit = 20) => {
		try {
			const response = await apiRequest(
				`/vendors/recent-activities?limit=${limit}`,
				{},
				0,
				1
			);
			return response;
		} catch (error) {
			console.error('Get recent activities error:', error);
			throw error;
		}
	},

	// Get performance metrics
	getPerformanceMetrics: async (period = 'month') => {
		try {
			const response = await apiRequest(
				`/vendors/performance?period=${period}`,
				{},
				0,
				1
			);
			return response;
		} catch (error) {
			console.error('Get performance metrics error:', error);
			throw error;
		}
	},
};

// ====================== UTILITY FUNCTIONS ======================
export const vendorUtils = {
	// Cache vendor data locally
	cacheVendorData: (vendorData) => {
		try {
			localStorage.setItem('vendorData', JSON.stringify(vendorData));
		} catch (error) {
			console.error('Failed to cache vendor data:', error);
		}
	},

	// Get cached vendor data
	getCachedVendorData: () => {
		try {
			const data = localStorage.getItem('vendorData');
			return data ? JSON.parse(data) : null;
		} catch (error) {
			console.error('Failed to get cached vendor data:', error);
			return null;
		}
	},

	// Clear vendor cache
	clearVendorCache: () => {
		try {
			localStorage.removeItem('vendorData');
		} catch (error) {
			console.error('Failed to clear vendor cache:', error);
		}
	},

	// Validate vendor session
	validateVendorSession: async () => {
		try {
			const response = await apiRequest('/vendors/validate-session', {}, 0, 4);
			return response.success;
		} catch (error) {
			console.error('Session validation failed:', error);
			return false;
		}
	},

	// Get vendor's current plan
	getVendorPlan: async () => {
		try {
			const response = await apiRequest('/vendors/plan', {}, 0, 1);
			return response;
		} catch (error) {
			console.error('Get vendor plan error:', error);
			throw error;
		}
	},

	// Format currency for display
	formatCurrency: (amount) => {
		if (!amount) return '₹0';
		return new Intl.NumberFormat('en-IN', {
			style: 'currency',
			currency: 'INR',
			minimumFractionDigits: 0,
		}).format(amount);
	},

	// Format date for display
	formatDate: (date) => {
		if (!date) return 'N/A';
		return new Date(date).toLocaleDateString('en-IN', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
		});
	},

	// Generate unique IDs
	generateId: () => {
		return Date.now().toString(36) + Math.random().toString(36).substr(2);
	},

	// Debounce function for API calls
	debounce: (func, wait) => {
		let timeout;
		return function executedFunction(...args) {
			const later = () => {
				clearTimeout(timeout);
				func(...args);
			};
			clearTimeout(timeout);
			timeout = setTimeout(later, wait);
		};
	},

	// Throttle function for API calls
	throttle: (func, limit) => {
		let inThrottle;
		return function () {
			const args = arguments;
			const context = this;
			if (!inThrottle) {
				func.apply(context, args);
				inThrottle = true;
				setTimeout(() => (inThrottle = false), limit);
			}
		};
	},
};

// ====================== COMPLETE API EXPORT ======================
export default {
	auth: authAPI,
	categories: categoryAPI,
	products: productsAPI,
	vendors: vendorsAPI,
	messages: messagesAPI,
	reviews: reviewsAPI,
	dashboard: dashboardAPI,
	utils: vendorUtils,
};
