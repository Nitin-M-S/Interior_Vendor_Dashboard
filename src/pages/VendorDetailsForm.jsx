// src/pages/VendorDetailsForm.jsx
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
	AlertCircle,
	CheckCircle,
	Image as ImageIcon,
	RefreshCw,
	Star,
	UserCheck,
	X,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
	useCompleteVendorRegistrationMutation,
	useGetAllCategoriesQuery,
} from '../store/api';

const VendorDetailsForm = () => {
	const navigate = useNavigate();
	const profileImageRef = useRef(null);
	const coverImageRef = useRef(null);

	// RTK Query hooks
	const [completeRegistration, { isLoading }] =
		useCompleteVendorRegistrationMutation();
	const { data: categoriesRes, isLoading: categoriesLoading } =
		useGetAllCategoriesQuery();

	// Get temp data from localStorage
	const [tempVendorData, setTempVendorData] = useState(null);

	// Local state
	const [formData, setFormData] = useState({
		phone: '',
		title: '',
		professionType: '',
		license: '',
		about: '',
		city: '',
		pincode: '',
		budgetLevel: '',
		languages: [],
		categories: [], // ✅ This will be auto-populated with all platform categories
		credentials: [],
		projectTypes: [],
		styles: [],
		businessHighlights: [],
	});

	// Image upload states
	const [imageFiles, setImageFiles] = useState({
		profileImage: null,
		coverImage: null,
	});

	const [imagePreviews, setImagePreviews] = useState({
		profileImage: null,
		coverImage: null,
	});

	const [notification, setNotification] = useState(null);
	const [formErrors, setFormErrors] = useState({});

	// Get platform categories
	const platformCategories = useMemo(() => {
		if (!categoriesRes?.data) return [];
		const allCategories = Array.isArray(categoriesRes.data)
			? categoriesRes.data
			: categoriesRes.data.categories || [];
		return allCategories.filter(
			(category) => category.categoryType === 'platform'
		);
	}, [categoriesRes]);

	// ✅ NEW: Auto-assign all platform categories when they're loaded
	useEffect(() => {
		if (platformCategories.length > 0) {
			const allCategoryTitles = platformCategories.map((cat) => cat.title);
			setFormData((prev) => ({
				...prev,
				categories: allCategoryTitles,
			}));
		}
	}, [platformCategories]);

	// Options
	const professionOptions = [
		'Interior Designer',
		'Architect',
		'Contractor',
		'Furniture Dealer',
		'Decorator',
		'Home Stylist',
		'Space Planner',
	];

	const budgetOptions = ['Low', 'Medium', 'High'];

	const languageOptions = [
		'English',
		'Hindi',
		'Tamil',
		'Telugu',
		'Kannada',
		'Malayalam',
		'Marathi',
		'Bengali',
		'Gujarati',
		'Punjabi',
		'Urdu',
		'Sanskrit',
	];

	const credentialOptions = [
		'Professional Certification',
		'Interior Design Degree',
		'Architecture License',
		'Contractor License',
		'Design Diploma',
		'Industry Experience',
	];

	const projectTypeOptions = [
		'Residential',
		'Commercial',
		'Industrial',
		'Hospitality',
		'Healthcare',
		'Educational',
		'Retail',
		'Office',
	];

	const styleOptions = [
		'Modern',
		'Traditional',
		'Contemporary',
		'Minimalist',
		'Industrial',
		'Scandinavian',
		'Indian',
		'European',
		'Bohemian',
		'Art Deco',
		'Mediterranean',
		'Rustic',
	];

	const businessHighlightOptions = [
		'Quality Service',
		'Affordable Pricing',
		'Quick Delivery',
		'Custom Designs',
		'Premium Materials',
		'Experienced Team',
		'Sustainable Practices',
		'Latest Trends',
		'Client Satisfaction',
	];

	// Load temp data on component mount
	useEffect(() => {
		const tempData = localStorage.getItem('tempVendorData');
		if (tempData) {
			const parsed = JSON.parse(tempData);
			setTempVendorData(parsed);

			// Set Google profile image preview if available
			if (parsed.googlePhotoURL) {
				setImagePreviews((prev) => ({
					...prev,
					profileImage: parsed.googlePhotoURL,
				}));
			}
		} else {
			// Redirect to registration if no temp data
			navigate('/vendor/registration');
		}
	}, [navigate]);

	// Notification helper
	const addNotification = (notif) => {
		setNotification(notif);
		setTimeout(() => setNotification(null), notif.duration || 5000);
	};

	// Handle input changes
	const handleInputChange = (field, value) => {
		setFormData((prev) => ({
			...prev,
			[field]: value,
		}));

		// Clear field error
		if (formErrors[field]) {
			setFormErrors((prev) => ({
				...prev,
				[field]: '',
			}));
		}
	};

	// Handle array field changes
	const handleArrayChange = (field, value) => {
		setFormData((prev) => ({
			...prev,
			[field]: prev[field].includes(value)
				? prev[field].filter((item) => item !== value)
				: [...prev[field], value],
		}));
	};

	// Handle image upload
	const handleImageUpload = (imageType, file) => {
		if (file && file.type.startsWith('image/')) {
			if (file.size > 5 * 1024 * 1024) {
				addNotification({
					type: 'error',
					message: 'Image size must be less than 5MB',
					duration: 3000,
				});
				return;
			}

			setImageFiles((prev) => ({
				...prev,
				[imageType]: file,
			}));

			const reader = new FileReader();
			reader.onload = (e) => {
				setImagePreviews((prev) => ({
					...prev,
					[imageType]: e.target.result,
				}));
			};
			reader.readAsDataURL(file);
		} else {
			addNotification({
				type: 'error',
				message: 'Please select a valid image file',
				duration: 3000,
			});
		}
	};

	// Remove image
	const removeImage = (imageType) => {
		setImageFiles((prev) => ({
			...prev,
			[imageType]: null,
		}));
		setImagePreviews((prev) => ({
			...prev,
			[imageType]:
				imageType === 'profileImage' && tempVendorData?.googlePhotoURL
					? tempVendorData.googlePhotoURL
					: null,
		}));
	};

	// Image upload component
	const ImageUploadArea = ({ imageType, label, preview, file }) => (
		<div className="space-y-2">
			<Label>{label}</Label>
			<div
				className="relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors border-gray-300 hover:border-gray-400"
				onClick={() => {
					if (imageType === 'profileImage') {
						profileImageRef.current?.click();
					} else {
						coverImageRef.current?.click();
					}
				}}>
				{preview ? (
					<div className="relative">
						<img
							src={preview}
							alt={`${label} preview`}
							className="max-w-full max-h-48 mx-auto rounded-lg object-cover"
						/>
						<Button
							type="button"
							variant="destructive"
							size="sm"
							className="absolute top-2 right-2"
							onClick={(e) => {
								e.stopPropagation();
								removeImage(imageType);
							}}>
							<X className="h-4 w-4" />
						</Button>
					</div>
				) : (
					<div className="space-y-2">
						<div className="flex justify-center">
							<ImageIcon className="h-12 w-12 text-gray-400" />
						</div>
						<div className="text-gray-600">
							<p className="font-medium">Click to upload</p>
							<p className="text-sm text-gray-500">PNG, JPG, GIF up to 5MB</p>
						</div>
					</div>
				)}
			</div>
			<input
				ref={imageType === 'profileImage' ? profileImageRef : coverImageRef}
				type="file"
				accept="image/*"
				onChange={(e) => {
					if (e.target.files[0]) {
						handleImageUpload(imageType, e.target.files[0]);
					}
				}}
				className="hidden"
			/>
		</div>
	);

	// ✅ UPDATED: Form validation - removed categories validation
	const validateForm = () => {
		const errors = {};

		if (!formData.phone.trim()) {
			errors.phone = 'Phone number is required';
		}

		if (!formData.professionType) {
			errors.professionType = 'Profession type is required';
		}

		// ✅ REMOVED: Categories validation since all categories are auto-assigned

		setFormErrors(errors);
		return Object.keys(errors).length === 0;
	};

	// ✅ UPDATED: Form submission with automatic category assignment
	const handleSubmit = async (e) => {
		e.preventDefault();

		if (!tempVendorData) {
			addNotification({
				type: 'error',
				message: 'Session expired. Please start registration again.',
				duration: 5000,
			});
			navigate('/vendor/registration');
			return;
		}

		// Validate form
		if (!validateForm()) {
			addNotification({
				type: 'error',
				message: 'Please fix the errors above',
				duration: 3000,
			});
			return;
		}

		try {
			const finalImageFiles = {
				profileImage: imageFiles.profileImage,
				coverImage: imageFiles.coverImage,
			};

			// ✅ ENSURE: All platform categories are assigned
			const allPlatformCategoryTitles = platformCategories.map(
				(cat) => cat.title
			);

			// Prepare registration data
			const registrationData = {
				// Firebase auth data
				firebaseUid: tempVendorData.firebaseUid,
				name: tempVendorData.name,
				email: tempVendorData.email,
				phone: formData.phone,
				authProvider: tempVendorData.authProvider,

				// Google photo URL
				googlePhotoURL: tempVendorData.googlePhotoURL || null,

				// Profile data
				...formData,

				// ✅ FORCE: Assign ALL platform categories
				categories: allPlatformCategoryTitles,

				// Set defaults for required fields
				title: formData.title || 'Professional',
				license: formData.license || 'N/A',
				about: formData.about || 'Professional interior design services',
				budgetLevel: formData.budgetLevel || 'Medium',

				// Ensure arrays have at least one item
				languages:
					formData.languages.length > 0 ? formData.languages : ['English'],
				credentials:
					formData.credentials.length > 0
						? formData.credentials
						: ['Professional Certification'],
				projectTypes:
					formData.projectTypes.length > 0
						? formData.projectTypes
						: ['Residential'],
				styles: formData.styles.length > 0 ? formData.styles : ['Modern'],
				businessHighlights:
					formData.businessHighlights.length > 0
						? formData.businessHighlights
						: ['Quality Service'],
			};

			console.log('🚀 Submitting registration data with ALL categories:', {
				...registrationData,
				categoriesCount: allPlatformCategoryTitles.length,
				categories: allPlatformCategoryTitles,
			});

			const result = await completeRegistration({
				vendorData: registrationData,
				images: finalImageFiles,
			}).unwrap();

			console.log('✅ Registration completed:', result);

			if (result.data.token) {
				localStorage.setItem('token', result.data.token);
				localStorage.setItem('user', JSON.stringify(result.data.vendor));
			}

			localStorage.removeItem('tempVendorData');

			addNotification({
				type: 'success',
				message: `Registration completed successfully! You now have access to all ${allPlatformCategoryTitles.length} service categories.`,
				duration: 5000,
			});

			setTimeout(() => {
				navigate('/vendor/dashboard');
			}, 2000);
		} catch (error) {
			console.error('❌ Registration completion error:', error);
			addNotification({
				type: 'error',
				message:
					error.data?.message ||
					'Failed to complete registration. Please try again.',
				duration: 5000,
			});
		}
	};

	// Show loading if no temp data
	if (!tempVendorData) {
		return (
			<div className="min-h-screen flex items-center justify-center">
				<div className="text-center">
					<RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
					<p className="text-gray-600">Loading...</p>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-gray-50 py-8 px-4">
			<div className="max-w-4xl mx-auto">
				{/* Header */}
				<div className="text-center mb-8">
					<h1 className="text-3xl font-bold text-gray-900">
						Complete Your Profile
					</h1>
					<p className="text-gray-600 mt-2">
						Just a few more details to set up your vendor account
					</p>
					<div className="mt-4 flex items-center justify-center">
						<div className="flex items-center space-x-2">
							<div className="w-3 h-3 bg-green-500 rounded-full"></div>
							<span className="text-sm text-gray-600">Account Created</span>
						</div>
						<div className="w-8 h-0.5 bg-gray-300 mx-4"></div>
						<div className="flex items-center space-x-2">
							<div className="w-3 h-3 bg-blue-500 rounded-full"></div>
							<span className="text-sm text-gray-600">Profile Details</span>
						</div>
					</div>
				</div>

				{/* Notification */}
				{notification && (
					<div
						className={`mb-6 p-4 rounded-md border-l-4 ${
							notification.type === 'success'
								? 'bg-green-50 border-green-400 text-green-700'
								: 'bg-red-50 border-red-400 text-red-700'
						}`}>
						<div className="flex items-center">
							{notification.type === 'success' ? (
								<CheckCircle className="h-5 w-5 mr-3" />
							) : (
								<AlertCircle className="h-5 w-5 mr-3" />
							)}
							{notification.message}
						</div>
					</div>
				)}

				{/* Account Info */}
				<Card className="mb-6">
					<CardHeader>
						<CardTitle className="flex items-center">
							<UserCheck className="h-5 w-5 mr-2" />
							Account Information
						</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div>
								<Label className="text-sm font-medium text-gray-600">
									Name
								</Label>
								<p className="text-gray-900">{tempVendorData.name}</p>
							</div>
							<div>
								<Label className="text-sm font-medium text-gray-600">
									Email
								</Label>
								<p className="text-gray-900">{tempVendorData.email}</p>
							</div>
							<div>
								<Label className="text-sm font-medium text-gray-600">
									Auth Provider
								</Label>
								<p className="text-gray-900 capitalize">
									{tempVendorData.authProvider}
								</p>
							</div>
						</div>
					</CardContent>
				</Card>

				{/* Profile Details Form */}
				<Card>
					<CardHeader>
						<CardTitle>Professional Details</CardTitle>
					</CardHeader>
					<CardContent>
						<form onSubmit={handleSubmit} className="space-y-6">
							{/* Phone Number - First Field */}
							<div>
								<Label htmlFor="phone">
									Phone Number <span className="text-red-500">*</span>
								</Label>
								<Input
									id="phone"
									type="tel"
									value={formData.phone}
									onChange={(e) => handleInputChange('phone', e.target.value)}
									placeholder="Enter your phone number"
									className={formErrors.phone ? 'border-red-500' : ''}
								/>
								{formErrors.phone && (
									<p className="text-sm text-red-500 mt-1">
										{formErrors.phone}
									</p>
								)}
								<p className="text-xs text-gray-500 mt-1">
									Required for customer communication and verification
								</p>
							</div>

							{/* Basic Professional Info */}
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div>
									<Label htmlFor="title">Professional Title</Label>
									<Input
										id="title"
										value={formData.title}
										onChange={(e) => handleInputChange('title', e.target.value)}
										placeholder="e.g., Senior Interior Designer"
									/>
								</div>
								<div>
									<Label htmlFor="professionType">
										Profession Type <span className="text-red-500">*</span>
									</Label>
									<Select
										value={formData.professionType}
										onValueChange={(value) =>
											handleInputChange('professionType', value)
										}>
										<SelectTrigger
											className={
												formErrors.professionType ? 'border-red-500' : ''
											}>
											<SelectValue placeholder="Select your profession" />
										</SelectTrigger>
										<SelectContent>
											{professionOptions.map((option) => (
												<SelectItem key={option} value={option}>
													{option}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
									{formErrors.professionType && (
										<p className="text-sm text-red-500 mt-1">
											{formErrors.professionType}
										</p>
									)}
								</div>
							</div>

							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div>
									<Label htmlFor="license">License Number</Label>
									<Input
										id="license"
										value={formData.license}
										onChange={(e) =>
											handleInputChange('license', e.target.value)
										}
										placeholder="Professional license number"
									/>
								</div>
								<div>
									<Label htmlFor="budgetLevel">Budget Level</Label>
									<Select
										value={formData.budgetLevel}
										onValueChange={(value) =>
											handleInputChange('budgetLevel', value)
										}>
										<SelectTrigger>
											<SelectValue placeholder="Select budget level" />
										</SelectTrigger>
										<SelectContent>
											{budgetOptions.map((option) => (
												<SelectItem key={option} value={option}>
													{option}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
							</div>

							{/* Location */}
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div>
									<Label htmlFor="city">City</Label>
									<Input
										id="city"
										value={formData.city}
										onChange={(e) => handleInputChange('city', e.target.value)}
										placeholder="Your city"
									/>
								</div>
								<div>
									<Label htmlFor="pincode">Pincode</Label>
									<Input
										id="pincode"
										value={formData.pincode}
										onChange={(e) =>
											handleInputChange('pincode', e.target.value)
										}
										placeholder="Area pincode"
									/>
								</div>
							</div>

							{/* About */}
							<div>
								<Label htmlFor="about">About Your Services</Label>
								<Textarea
									id="about"
									value={formData.about}
									onChange={(e) => handleInputChange('about', e.target.value)}
									placeholder="Tell us about your interior design services..."
									rows={4}
								/>
							</div>

							{/* ✅ UPDATED: Auto-assigned Platform Categories (Read-only display) */}
							<div>
								<Label className="flex items-center">
									<Star className="h-4 w-4 mr-2 text-yellow-500" />
									Service Categories
									<Badge variant="secondary" className="ml-2">
										Auto-assigned: All Categories
									</Badge>
								</Label>
								<p className="text-sm text-gray-600 mb-3">
									You will automatically have access to all{' '}
									{platformCategories.length} platform categories. No selection
									required - you can offer services in all categories!
								</p>

								{categoriesLoading ? (
									<div className="flex items-center justify-center p-4">
										<RefreshCw className="h-5 w-5 animate-spin mr-2" />
										Loading categories...
									</div>
								) : (
									<div className="border rounded-lg p-4 bg-green-50">
										<div className="flex items-center mb-3">
											<CheckCircle className="h-5 w-5 text-green-500 mr-2" />
											<span className="font-medium text-green-700">
												All {platformCategories.length} categories will be
												assigned to your account:
											</span>
										</div>
										<div className="grid grid-cols-2 md:grid-cols-3 gap-2">
											{platformCategories.map((category) => (
												<Badge
													key={category._id}
													variant="outline"
													className="justify-start border-green-200 text-green-700 bg-green-50">
													<Star className="h-3 w-3 mr-1" />
													{category.title}
												</Badge>
											))}
										</div>
									</div>
								)}

								<div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
									<div className="flex items-start">
										<AlertCircle className="h-4 w-4 text-blue-500 mr-2 mt-0.5" />
										<div className="text-sm text-blue-700">
											<p className="font-medium">Why all categories?</p>
											<p>
												This gives you maximum flexibility to showcase your work
												across all service areas and reach more customers.
											</p>
										</div>
									</div>
								</div>
							</div>

							{/* Multi-select sections */}
							{[
								{
									field: 'languages',
									label: 'Languages',
									options: languageOptions,
								},
								{
									field: 'credentials',
									label: 'Credentials',
									options: credentialOptions,
								},
								{
									field: 'projectTypes',
									label: 'Project Types',
									options: projectTypeOptions,
								},
								{
									field: 'styles',
									label: 'Design Styles',
									options: styleOptions,
								},
								{
									field: 'businessHighlights',
									label: 'Business Highlights',
									options: businessHighlightOptions,
								},
							].map(({ field, label, options }) => (
								<div key={field}>
									<Label>{label}</Label>
									<div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-2">
										{options.map((option) => (
											<div key={option} className="flex items-center space-x-2">
												<Checkbox
													id={`${field}-${option}`}
													checked={formData[field].includes(option)}
													onCheckedChange={() =>
														handleArrayChange(field, option)
													}
												/>
												<Label
													htmlFor={`${field}-${option}`}
													className="text-sm cursor-pointer">
													{option}
												</Label>
											</div>
										))}
									</div>
									{formData[field].length > 0 && (
										<div className="flex flex-wrap gap-2 mt-2">
											{formData[field].map((item) => (
												<Badge
													key={item}
													variant="outline"
													className="cursor-pointer"
													onClick={() => handleArrayChange(field, item)}>
													{item}
													<X className="h-3 w-3 ml-1" />
												</Badge>
											))}
										</div>
									)}
								</div>
							))}

							{/* Image Upload */}
							<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
								<ImageUploadArea
									imageType="profileImage"
									label="Profile Image"
									preview={imagePreviews.profileImage}
									file={imageFiles.profileImage}
								/>
								<ImageUploadArea
									imageType="coverImage"
									label="Cover Image"
									preview={imagePreviews.coverImage}
									file={imageFiles.coverImage}
								/>
							</div>

							{/* Submit Button */}
							<div className="flex justify-end space-x-4">
								<Button
									type="button"
									variant="outline"
									onClick={() => navigate('/vendor/registration')}>
									Back to Registration
								</Button>
								<Button type="submit" disabled={isLoading}>
									{isLoading ? (
										<>
											<RefreshCw className="h-4 w-4 mr-2 animate-spin" />
											Completing Registration...
										</>
									) : (
										<>
											<UserCheck className="h-4 w-4 mr-2" />
											Complete Registration
										</>
									)}
								</Button>
							</div>
						</form>
					</CardContent>
				</Card>
			</div>
		</div>
	);
};

export default VendorDetailsForm;
