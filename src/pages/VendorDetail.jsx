// src/pages/VendorDetail.jsx
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
	ArrowLeft,
	Award,
	Briefcase,
	Calendar,
	Edit,
	Eye,
	Globe,
	ImageIcon,
	Mail,
	MapPin,
	Phone,
	Save,
	Shield,
	Star,
	Trash2,
	Upload,
	User,
	X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

// ✅ Import ALL RTK Query hooks (existing + new)
import {
	useDeletePortfolioImageMutation,
	useGetVendorProfileQuery,
	useUpdateVendorImagesMutation,
	useUpdateVendorProfileMutation,
	useUploadPortfolioImagesMutation,
} from '../store/api';

const VendorDetail = () => {
	const navigate = useNavigate();
	const { isAuthenticated } = useSelector((state) => state.auth);

	// ✅ State for edit mode and comprehensive form data
	const [isEditing, setIsEditing] = useState(false);
	const [formData, setFormData] = useState({
		name: '',
		title: '',
		email: '',
		phone: '',
		about: '',
		professionType: '',
		license: '',
		location: {
			city: '',
			state: '',
			pincode: '',
		},
		categories: [],
		projectTypes: [],
		styles: [],
		languages: [],
		businessHighlights: [],
		credentials: [],
		budgetLevel: '',
	});

	// ✅ NEW: Portfolio management state
	const [portfolioFiles, setPortfolioFiles] = useState([]);
	const [portfolioPreview, setPortfolioPreview] = useState([]);

	// ✅ NEW: Profile & Cover image management state
	const [profileImageFile, setProfileImageFile] = useState(null);
	const [coverImageFile, setCoverImageFile] = useState(null);
	const [profileImagePreview, setProfileImagePreview] = useState(null);
	const [coverImagePreview, setCoverImagePreview] = useState(null);

	// ✅ RTK Query hooks (existing + new)
	const {
		data: vendorData,
		error: vendorError,
		isLoading: vendorLoading,
		refetch: refetchVendor,
	} = useGetVendorProfileQuery(undefined, {
		skip: !isAuthenticated,
		refetchOnFocus: true,
		refetchOnMountOrArgChange: true,
	});

	const [updateVendorProfile, { isLoading: isUpdating }] =
		useUpdateVendorProfileMutation();

	// ✅ NEW: Portfolio management hooks
	const [uploadPortfolioImages, { isLoading: isUploadingPortfolio }] =
		useUploadPortfolioImagesMutation();
	const [deletePortfolioImage, { isLoading: isDeletingPortfolio }] =
		useDeletePortfolioImageMutation();

	// ✅ NEW: Profile & Cover image update hook
	const [updateVendorImages, { isLoading: isUpdatingImages }] =
		useUpdateVendorImagesMutation();

	// ✅ Extract vendor data
	const vendor = vendorData?.data?.vendor;
	useEffect(() => {
		console.log('Vendor data loaded:', vendor);
	}, [vendor]);

	// ✅ Initialize form data when vendor data loads
	useEffect(() => {
		if (vendor) {
			setFormData({
				name: vendor.name || '',
				title: vendor.title || '',
				email: vendor.email || '',
				phone: vendor.phone || '',
				about: vendor.about || '',
				professionType: vendor.professionType || '',
				license: vendor.license || '',
				location: {
					city: vendor.location?.city || '',
					state: vendor.location?.state || '',
					pincode: vendor.location?.pincode || '',
				},
				categories: vendor.categories || [],
				projectTypes: vendor.projectTypes || [],
				styles: vendor.styles || [],
				languages: vendor.languages || [],
				businessHighlights: vendor.businessHighlights || [],
				credentials: vendor.credentials || [],
				budgetLevel: vendor.budgetLevel || '',
			});
		}
	}, [vendor]);

	// ✅ Handle form input changes
	const handleInputChange = (field, value) => {
		if (field.includes('.')) {
			const [parent, child] = field.split('.');
			setFormData((prev) => ({
				...prev,
				[parent]: {
					...prev[parent],
					[child]: value,
				},
			}));
		} else {
			setFormData((prev) => ({
				...prev,
				[field]: value,
			}));
		}
	};

	// ✅ Handle array field changes
	const handleArrayFieldChange = (field, value) => {
		const arrayValue = value
			.split(',')
			.map((item) => item.trim())
			.filter(Boolean);
		setFormData((prev) => ({
			...prev,
			[field]: arrayValue,
		}));
	};

	// ✅ Handle profile update
	const handleUpdateProfile = async () => {
		try {
			console.log('🔄 Starting profile update...', formData);
			const result = await updateVendorProfile({
				profileData: formData,
				images: {},
			}).unwrap();
			console.log('✅ Profile updated:', result);

			// ✅ Force manual refetch after successful update
			await refetchVendor();
			setIsEditing(false);
			alert('Profile updated successfully!');
		} catch (error) {
			console.error('❌ Profile update error:', error);
			alert('Failed to update profile. Please try again.');
		}
	};

	// ✅ Handle cancel edit
	const handleCancelEdit = () => {
		setIsEditing(false);
		// Reset form data to original vendor data
		if (vendor) {
			setFormData({
				name: vendor.name || '',
				title: vendor.title || '',
				email: vendor.email || '',
				phone: vendor.phone || '',
				about: vendor.about || '',
				professionType: vendor.professionType || '',
				license: vendor.license || '',
				location: {
					city: vendor.location?.city || '',
					state: vendor.location?.state || '',
					pincode: vendor.location?.pincode || '',
				},
				categories: vendor.categories || [],
				projectTypes: vendor.projectTypes || [],
				styles: vendor.styles || [],
				languages: vendor.languages || [],
				businessHighlights: vendor.businessHighlights || [],
				credentials: vendor.credentials || [],
				budgetLevel: vendor.budgetLevel || '',
			});
		}
	};

	// ✅ NEW: Portfolio file selection handler
	const handlePortfolioFileSelect = (e) => {
		const files = Array.from(e.target.files);
		setPortfolioFiles(files);

		// Create preview URLs
		const previewUrls = files.map((file) => ({
			file,
			url: URL.createObjectURL(file),
			name: file.name,
		}));
		setPortfolioPreview(previewUrls);
	};

	// ✅ NEW: Portfolio upload handler
	const handlePortfolioUpload = async () => {
		if (portfolioFiles.length === 0) {
			alert('Please select images to upload');
			return;
		}

		try {
			console.log('📤 Uploading portfolio images...', portfolioFiles);
			const result = await uploadPortfolioImages({
				images: portfolioFiles,
			}).unwrap();

			console.log('✅ Portfolio uploaded:', result);

			// Clear selected files and preview
			setPortfolioFiles([]);
			setPortfolioPreview([]);

			// Clear the file input
			const fileInput = document.getElementById('portfolio-upload');
			if (fileInput) fileInput.value = '';

			// Refresh vendor data
			await refetchVendor();
			alert('Portfolio images uploaded successfully!');
		} catch (error) {
			console.error('❌ Portfolio upload error:', error);
			alert('Failed to upload portfolio images. Please try again.');
		}
	};

	// ✅ NEW: Portfolio delete handler
	const handlePortfolioDelete = async (imageUrl) => {
		if (!confirm('Are you sure you want to delete this portfolio image?')) {
			return;
		}

		try {
			console.log('🗑️ Deleting portfolio image:', imageUrl);
			const result = await deletePortfolioImage({ imageUrl }).unwrap();

			console.log('✅ Portfolio image deleted:', result);
			await refetchVendor();
			alert('Portfolio image deleted successfully!');
		} catch (error) {
			console.error('❌ Portfolio delete error:', error);
			alert('Failed to delete portfolio image. Please try again.');
		}
	};

	// ✅ NEW: Clear portfolio preview
	const clearPortfolioPreview = () => {
		setPortfolioFiles([]);
		setPortfolioPreview([]);
		const fileInput = document.getElementById('portfolio-upload');
		if (fileInput) fileInput.value = '';
	};

	// ✅ NEW: Profile image selection handler
	const handleProfileImageSelect = (e) => {
		const file = e.target.files[0];
		if (file) {
			setProfileImageFile(file);
			setProfileImagePreview(URL.createObjectURL(file));
		}
	};

	// ✅ NEW: Cover image selection handler
	const handleCoverImageSelect = (e) => {
		const file = e.target.files[0];
		if (file) {
			setCoverImageFile(file);
			setCoverImagePreview(URL.createObjectURL(file));
		}
	};

	// ✅ NEW: Update vendor images handler
	const handleUpdateVendorImages = async () => {
		if (!profileImageFile && !coverImageFile) {
			alert('Please select at least one image to update');
			return;
		}

		try {
			console.log('📤 Updating vendor images...', {
				profileImageFile,
				coverImageFile,
			});
			const result = await updateVendorImages({
				profileImage: profileImageFile,
				coverImage: coverImageFile,
			}).unwrap();

			console.log('✅ Vendor images updated:', result);

			// Clear selected files and previews
			setProfileImageFile(null);
			setCoverImageFile(null);
			setProfileImagePreview(null);
			setCoverImagePreview(null);

			// Clear file inputs
			const profileInput = document.getElementById('profile-image-update');
			const coverInput = document.getElementById('cover-image-update');
			if (profileInput) profileInput.value = '';
			if (coverInput) coverInput.value = '';

			// Refresh vendor data
			await refetchVendor();
			alert('Vendor images updated successfully!');
		} catch (error) {
			console.error('❌ Vendor images update error:', error);
			alert('Failed to update vendor images. Please try again.');
		}
	};

	// ✅ NEW: Clear image previews
	const clearImagePreviews = () => {
		setProfileImageFile(null);
		setCoverImageFile(null);
		setProfileImagePreview(null);
		setCoverImagePreview(null);
		const profileInput = document.getElementById('profile-image-update');
		const coverInput = document.getElementById('cover-image-update');
		if (profileInput) profileInput.value = '';
		if (coverInput) coverInput.value = '';
	};

	// ✅ Calculate profile completion percentage
	const calculateProfileCompletion = (vendor) => {
		if (!vendor) return 0;

		const fields = [
			vendor.name,
			vendor.title,
			vendor.email,
			vendor.phone,
			vendor.about,
			vendor.professionType,
			vendor.license,
			vendor.location?.city,
			vendor.location?.pincode,
			vendor.categories?.length > 0,
			vendor.projectTypes?.length > 0,
			vendor.styles?.length > 0,
			vendor.languages?.length > 0,
			vendor.businessHighlights?.length > 0,
			vendor.credentials?.length > 0,
			vendor.budgetLevel,
			vendor.images?.profileImage,
			vendor.images?.coverImage,
		];

		const completedFields = fields.filter(Boolean).length;
		return Math.round((completedFields / fields.length) * 100);
	};

	// ✅ Loading state
	if (vendorLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="text-center">
					<div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
					<p className="text-gray-600">Loading vendor profile...</p>
				</div>
			</div>
		);
	}

	// ✅ Error state
	if (vendorError) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="text-center">
					<div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
						<h2 className="text-red-800 font-semibold mb-2">Error</h2>
						<p className="text-red-600 mb-4">
							Error loading vendor profile: {vendorError.message}
						</p>
						<Button onClick={() => window.location.reload()} variant="outline">
							Retry
						</Button>
					</div>
				</div>
			</div>
		);
	}

	// ✅ No vendor data
	if (!vendor) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="text-center">
					<h2 className="text-xl font-semibold mb-2">No Profile Found</h2>
					<p className="text-gray-600 mb-4">
						Unable to load your vendor profile.
					</p>
					<Button onClick={() => navigate('/dashboard')} variant="outline">
						Go to Dashboard
					</Button>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-gray-50">
			<div className="max-w-6xl mx-auto px-4 py-8">
				{/* Header */}
				<div className="flex items-center justify-between mb-8">
					<div className="flex items-center gap-4">
						<Button
							variant="ghost"
							size="sm"
							onClick={() => navigate('/dashboard')}>
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to Dashboard
						</Button>
						<h1 className="text-2xl font-bold">Vendor Profile</h1>
					</div>
					<div className="flex items-center gap-3">
						<Badge variant="secondary">
							{calculateProfileCompletion(vendor)}% Complete
						</Badge>
						{!isEditing ? (
							<Button
								onClick={() => setIsEditing(true)}
								className="flex items-center gap-2">
								<Edit className="h-4 w-4" />
								Edit Profile
							</Button>
						) : (
							<div className="flex gap-2">
								<Button onClick={handleCancelEdit} variant="outline">
									Cancel
								</Button>
								<Button
									onClick={handleUpdateProfile}
									disabled={isUpdating}
									className="flex items-center gap-2">
									<Save className="h-4 w-4" />
									{isUpdating ? 'Saving...' : 'Save Changes'}
								</Button>
							</div>
						)}
					</div>
				</div>

				{/* Profile Header Card */}
				<Card className="mb-8">
					<CardContent className="p-6">
						<div className="flex items-start gap-6">
							<Avatar className="h-24 w-24">
								<img
									src={vendor.images?.profileImage || '/default-avatar.png'}
									alt={vendor.name}
									className="object-cover"
								/>
							</Avatar>
							<div className="flex-1">
								<div className="flex items-center gap-3 mb-2">
									<h1 className="text-2xl font-bold">{vendor.name}</h1>
									{vendor.isVerified && (
										<Badge
											variant="default"
											className="bg-green-100 text-green-800">
											<Shield className="h-3 w-3 mr-1" />
											Verified
										</Badge>
									)}
								</div>
								<p className="text-gray-600 mb-3">{vendor.title}</p>
								<div className="flex flex-wrap gap-4 text-sm text-gray-500">
									<div className="flex items-center gap-1">
										<Mail className="h-4 w-4" />
										{vendor.email}
									</div>
									<div className="flex items-center gap-1">
										<Phone className="h-4 w-4" />
										{vendor.phone}
									</div>
									<div className="flex items-center gap-1">
										<MapPin className="h-4 w-4" />
										{vendor.location?.city}, {vendor.location?.state}
									</div>
									<div className="flex items-center gap-1">
										<Calendar className="h-4 w-4" />
										Joined{' '}
										{new Date(vendor.createdAt).toLocaleDateString('en-US', {
											year: 'numeric',
											month: 'long',
											day: 'numeric',
										})}
									</div>
								</div>
							</div>
						</div>
					</CardContent>
				</Card>

				{/* Status Alert */}
				{vendor.status === 'rejected' && (
					<Card className="mb-8 border-red-200 bg-red-50">
						<CardContent className="p-6">
							<div className="flex items-center gap-2 text-red-800">
								<X className="h-5 w-5" />
								<h3 className="font-semibold">Profile Rejected</h3>
							</div>
							<p className="text-red-700 mt-2">
								Reason: {vendor.rejectionReason}
							</p>
						</CardContent>
					</Card>
				)}

				{/* Main Content Tabs */}
				<Tabs defaultValue="profile" className="space-y-6">
					<TabsList className="grid w-full grid-cols-5">
						<TabsTrigger value="profile">Profile</TabsTrigger>
						<TabsTrigger value="business">Business</TabsTrigger>
						<TabsTrigger value="portfolio">Portfolio</TabsTrigger>
						<TabsTrigger value="images">Images</TabsTrigger>
						<TabsTrigger value="settings">Settings</TabsTrigger>
					</TabsList>

					{/* Profile Tab */}
					<TabsContent value="profile">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center gap-2">
										<User className="h-5 w-5" />
										Personal Information
									</CardTitle>
								</CardHeader>
								<CardContent className="space-y-4">
									<div>
										<Label htmlFor="name">Full Name</Label>
										{isEditing ? (
											<Input
												id="name"
												value={formData.name}
												onChange={(e) =>
													handleInputChange('name', e.target.value)
												}
												placeholder="Enter your full name"
											/>
										) : (
											<p className="text-gray-700 mt-1">{vendor.name}</p>
										)}
									</div>
									<div>
										<Label htmlFor="title">Professional Title</Label>
										{isEditing ? (
											<Input
												id="title"
												value={formData.title}
												onChange={(e) =>
													handleInputChange('title', e.target.value)
												}
												placeholder="e.g., Senior Interior Designer"
											/>
										) : (
											<p className="text-gray-700 mt-1">{vendor.title}</p>
										)}
									</div>
									<div>
										<Label htmlFor="email">Email Address</Label>
										{isEditing ? (
											<Input
												id="email"
												type="email"
												value={formData.email}
												onChange={(e) =>
													handleInputChange('email', e.target.value)
												}
												placeholder="Enter your email"
											/>
										) : (
											<p className="text-gray-700 mt-1">{vendor.email}</p>
										)}
									</div>
									<div>
										<Label htmlFor="phone">Phone Number</Label>
										{isEditing ? (
											<Input
												id="phone"
												value={formData.phone}
												onChange={(e) =>
													handleInputChange('phone', e.target.value)
												}
												placeholder="Enter your phone number"
											/>
										) : (
											<p className="text-gray-700 mt-1">{vendor.phone}</p>
										)}
									</div>
									<div>
										<Label htmlFor="about">About Me</Label>
										{isEditing ? (
											<Textarea
												id="about"
												value={formData.about}
												onChange={(e) =>
													handleInputChange('about', e.target.value)
												}
												placeholder="Tell us about yourself and your experience"
												rows={4}
											/>
										) : (
											<p className="text-gray-700 mt-1">{vendor.about}</p>
										)}
									</div>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<CardTitle className="flex items-center gap-2">
										<MapPin className="h-5 w-5" />
										Location & Contact
									</CardTitle>
								</CardHeader>
								<CardContent className="space-y-4">
									<div>
										<Label htmlFor="city">City</Label>
										{isEditing ? (
											<Input
												id="city"
												value={formData.location.city}
												onChange={(e) =>
													handleInputChange('location.city', e.target.value)
												}
												placeholder="Enter your city"
											/>
										) : (
											<p className="text-gray-700 mt-1">
												{vendor.location?.city || 'Not specified'}
											</p>
										)}
									</div>
									<div>
										<Label htmlFor="state">State</Label>
										{isEditing ? (
											<Input
												id="state"
												value={formData.location.state}
												onChange={(e) =>
													handleInputChange('location.state', e.target.value)
												}
												placeholder="Enter your state"
											/>
										) : (
											<p className="text-gray-700 mt-1">
												{vendor.location?.state || 'Not specified'}
											</p>
										)}
									</div>
									<div>
										<Label htmlFor="pincode">Pincode</Label>
										{isEditing ? (
											<Input
												id="pincode"
												value={formData.location.pincode}
												onChange={(e) =>
													handleInputChange('location.pincode', e.target.value)
												}
												placeholder="Enter your pincode"
											/>
										) : (
											<p className="text-gray-700 mt-1">
												{vendor.location?.pincode || 'Not specified'}
											</p>
										)}
									</div>
									<div>
										<Label>Member Since</Label>
										<p className="text-gray-700 mt-1">
											{new Date(vendor.createdAt).toLocaleDateString('en-US', {
												year: 'numeric',
												month: 'long',
												day: 'numeric',
											})}
										</p>
									</div>
								</CardContent>
							</Card>
						</div>
					</TabsContent>

					{/* Business Tab */}
					<TabsContent value="business">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<Card>
								<CardHeader>
									<CardTitle className="flex items-center gap-2">
										<Briefcase className="h-5 w-5" />
										Professional Details
									</CardTitle>
								</CardHeader>
								<CardContent className="space-y-4">
									<div>
										<Label htmlFor="professionType">Profession Type</Label>
										{isEditing ? (
											<Input
												id="professionType"
												value={formData.professionType}
												onChange={(e) =>
													handleInputChange('professionType', e.target.value)
												}
												placeholder="e.g., Interior Designer, Architect"
											/>
										) : (
											<p className="text-gray-700 mt-1">
												{vendor.professionType || 'Not specified'}
											</p>
										)}
									</div>
									<div>
										<Label htmlFor="budgetLevel">Budget Level</Label>
										{isEditing ? (
											<select
												id="budgetLevel"
												value={formData.budgetLevel}
												onChange={(e) =>
													handleInputChange('budgetLevel', e.target.value)
												}
												className="w-full p-2 border border-gray-300 rounded-md">
												<option value="">Select budget level</option>
												<option value="Low">Low (₹10,000 - ₹50,000)</option>
												<option value="Medium">
													Medium (₹50,000 - ₹2,00,000)
												</option>
												<option value="High">High (₹2,00,000+)</option>
											</select>
										) : (
											<p className="text-gray-700 mt-1">
												{vendor.budgetLevel || 'Not specified'}
											</p>
										)}
									</div>
									<div>
										<Label htmlFor="license">License Number</Label>
										{isEditing ? (
											<Input
												id="license"
												value={formData.license}
												onChange={(e) =>
													handleInputChange('license', e.target.value)
												}
												placeholder="Enter your license number"
											/>
										) : (
											<p className="text-gray-700 mt-1">
												{vendor.license || 'Not provided'}
											</p>
										)}
									</div>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<CardTitle className="flex items-center gap-2">
										<Award className="h-5 w-5" />
										Skills & Expertise
									</CardTitle>
								</CardHeader>
								<CardContent className="space-y-4">
									<div>
										<Label htmlFor="languages">Languages</Label>
										{isEditing ? (
											<Input
												id="languages"
												value={formData.languages.join(', ')}
												onChange={(e) =>
													handleArrayFieldChange('languages', e.target.value)
												}
												placeholder="e.g., English, Hindi, Spanish"
											/>
										) : (
											<div className="flex flex-wrap gap-2 mt-1">
												{vendor.languages?.length > 0 ? (
													vendor.languages.map((lang, index) => (
														<Badge key={index} variant="secondary">
															{lang}
														</Badge>
													))
												) : (
													<p className="text-gray-500">
														No languages specified
													</p>
												)}
											</div>
										)}
									</div>
									<div>
										<Label htmlFor="projectTypes">Project Types</Label>
										{isEditing ? (
											<Input
												id="projectTypes"
												value={formData.projectTypes.join(', ')}
												onChange={(e) =>
													handleArrayFieldChange('projectTypes', e.target.value)
												}
												placeholder="e.g., Residential, Commercial, Office"
											/>
										) : (
											<div className="flex flex-wrap gap-2 mt-1">
												{vendor.projectTypes?.length > 0 ? (
													vendor.projectTypes.map((type, index) => (
														<Badge key={index} variant="secondary">
															{type}
														</Badge>
													))
												) : (
													<p className="text-gray-500">
														No project types specified
													</p>
												)}
											</div>
										)}
									</div>
									<div>
										<Label htmlFor="styles">Design Styles</Label>
										{isEditing ? (
											<Input
												id="styles"
												value={formData.styles.join(', ')}
												onChange={(e) =>
													handleArrayFieldChange('styles', e.target.value)
												}
												placeholder="e.g., Modern, Traditional, Minimalist"
											/>
										) : (
											<div className="flex flex-wrap gap-2 mt-1">
												{vendor.styles?.length > 0 ? (
													vendor.styles.map((style, index) => (
														<Badge key={index} variant="secondary">
															{style}
														</Badge>
													))
												) : (
													<p className="text-gray-500">No styles specified</p>
												)}
											</div>
										)}
									</div>
									<div>
										<Label htmlFor="credentials">Credentials</Label>
										{isEditing ? (
											<Input
												id="credentials"
												value={formData.credentials.join(', ')}
												onChange={(e) =>
													handleArrayFieldChange('credentials', e.target.value)
												}
												placeholder="e.g., Certified Interior Designer, Bachelor's in Architecture"
											/>
										) : (
											<div className="flex flex-wrap gap-2 mt-1">
												{vendor.credentials?.length > 0 ? (
													vendor.credentials.map((credential, index) => (
														<Badge key={index} variant="secondary">
															{credential}
														</Badge>
													))
												) : (
													<p className="text-gray-500">No credentials listed</p>
												)}
											</div>
										)}
									</div>
								</CardContent>
							</Card>
						</div>
					</TabsContent>

					{/* ✅ Portfolio Tab */}
					<TabsContent value="portfolio">
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center gap-2">
									<Briefcase className="h-5 w-5" />
									Portfolio Images
								</CardTitle>
							</CardHeader>
							<CardContent>
								{/* Upload Section */}
								<div className="mb-6">
									<Label
										htmlFor="portfolio-upload"
										className="text-base font-medium">
										Upload Portfolio Images
									</Label>
									<Input
										id="portfolio-upload"
										type="file"
										accept="image/*"
										multiple
										onChange={handlePortfolioFileSelect}
										disabled={isUploadingPortfolio}
										className="mt-2"
									/>
									<p className="text-sm text-gray-500 mt-1">
										Select multiple images (max 10). Supported formats: JPG,
										PNG, WEBP
									</p>

									{/* Preview Selected Images */}
									{portfolioPreview.length > 0 && (
										<div className="mt-4">
											<div className="flex items-center justify-between mb-3">
												<p className="text-sm font-medium">
													{portfolioPreview.length} image(s) selected
												</p>
												<Button
													onClick={clearPortfolioPreview}
													variant="outline"
													size="sm">
													Clear Selection
												</Button>
											</div>

											<div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
												{portfolioPreview.map((preview, index) => (
													<div key={index} className="relative">
														<img
															src={preview.url}
															alt={`Preview ${index + 1}`}
															className="w-full h-24 object-cover rounded-lg border"
														/>
														<p className="text-xs text-gray-500 mt-1 truncate">
															{preview.name}
														</p>
													</div>
												))}
											</div>

											<Button
												onClick={handlePortfolioUpload}
												disabled={isUploadingPortfolio}
												className="w-full">
												{isUploadingPortfolio ? (
													<>
														<Upload className="h-4 w-4 mr-2 animate-spin" />
														Uploading...
													</>
												) : (
													<>
														<Upload className="h-4 w-4 mr-2" />
														Upload Portfolio Images
													</>
												)}
											</Button>
										</div>
									)}
								</div>

								{/* Portfolio Gallery */}
								<div className="space-y-4">
									<h3 className="text-lg font-medium">Current Portfolio</h3>

									{vendor?.images?.portfolio?.length > 0 ? (
										<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
											{vendor.images.portfolio.map((imageUrl, index) => (
												<div key={index} className="relative group">
													<img
														src={imageUrl}
														alt={`Portfolio ${index + 1}`}
														className="w-full h-48 object-cover rounded-lg border shadow-sm hover:shadow-md transition-shadow"
													/>
													<div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all duration-200 rounded-lg flex items-center justify-center">
														<Button
															onClick={() => handlePortfolioDelete(imageUrl)}
															disabled={isDeletingPortfolio}
															variant="destructive"
															size="sm"
															className="opacity-0 group-hover:opacity-100 transition-opacity">
															<Trash2 className="h-4 w-4" />
														</Button>
													</div>
												</div>
											))}
										</div>
									) : (
										<div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
											<ImageIcon className="h-12 w-12 mx-auto mb-4 text-gray-400" />
											<p className="text-gray-500 text-lg mb-2">
												No portfolio images uploaded yet
											</p>
											<p className="text-sm text-gray-400">
												Upload images to showcase your work and attract more
												clients!
											</p>
										</div>
									)}
								</div>
							</CardContent>
						</Card>
					</TabsContent>

					{/* ✅ NEW: Images Tab */}
					<TabsContent value="images">
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center gap-2">
									<ImageIcon className="h-5 w-5" />
									Profile & Cover Images
								</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-8">
									{/* Profile Image Section */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Profile Image</h3>

										{/* Current Profile Image */}
										<div className="space-y-2">
											<Label>Current Profile Image</Label>
											<div className="relative">
												<img
													src={
														vendor?.images?.profileImage ||
														'/default-avatar.png'
													}
													alt="Current Profile"
													className="w-32 h-32 object-cover rounded-lg border shadow-sm"
												/>
											</div>
										</div>

										{/* Profile Image Upload */}
										<div className="space-y-2">
											<Label htmlFor="profile-image-update">
												Update Profile Image
											</Label>
											<Input
												id="profile-image-update"
												type="file"
												accept="image/*"
												onChange={handleProfileImageSelect}
												disabled={isUpdatingImages}
											/>
											{profileImagePreview && (
												<div className="mt-3">
													<Label>Preview</Label>
													<img
														src={profileImagePreview}
														alt="Profile Preview"
														className="w-32 h-32 object-cover rounded-lg border shadow-sm"
													/>
												</div>
											)}
										</div>
									</div>

									{/* Cover Image Section */}
									<div className="space-y-4">
										<h3 className="text-lg font-medium">Cover Image</h3>

										{/* Current Cover Image */}
										<div className="space-y-2">
											<Label>Current Cover Image</Label>
											<div className="relative">
												<img
													src={
														vendor?.images?.coverImage || '/default-cover.png'
													}
													alt="Current Cover"
													className="w-full h-32 object-cover rounded-lg border shadow-sm"
												/>
											</div>
										</div>

										{/* Cover Image Upload */}
										<div className="space-y-2">
											<Label htmlFor="cover-image-update">
												Update Cover Image
											</Label>
											<Input
												id="cover-image-update"
												type="file"
												accept="image/*"
												onChange={handleCoverImageSelect}
												disabled={isUpdatingImages}
											/>
											{coverImagePreview && (
												<div className="mt-3">
													<Label>Preview</Label>
													<img
														src={coverImagePreview}
														alt="Cover Preview"
														className="w-full h-32 object-cover rounded-lg border shadow-sm"
													/>
												</div>
											)}
										</div>
									</div>
								</div>

								{/* Action Buttons */}
								<div className="flex gap-3 mt-6">
									<Button
										onClick={handleUpdateVendorImages}
										disabled={
											isUpdatingImages || (!profileImageFile && !coverImageFile)
										}
										className="flex items-center gap-2">
										{isUpdatingImages ? (
											<>
												<Upload className="h-4 w-4 animate-spin" />
												Updating...
											</>
										) : (
											<>
												<Upload className="h-4 w-4" />
												Update Images
											</>
										)}
									</Button>

									<Button
										onClick={clearImagePreviews}
										variant="outline"
										disabled={isUpdatingImages}>
										Clear Selection
									</Button>
								</div>

								{/* Helper Text */}
								<div className="mt-4 p-4 bg-blue-50 rounded-lg">
									<p className="text-sm text-blue-700">
										<strong>Tips:</strong>
									</p>
									<ul className="text-sm text-blue-600 mt-2 space-y-1">
										<li>• Profile image: Best size is 300x300px (square)</li>
										<li>• Cover image: Best size is 800x400px (landscape)</li>
										<li>• Supported formats: JPG, PNG, WEBP</li>
										<li>• You can update one or both images at once</li>
									</ul>
								</div>
							</CardContent>
						</Card>
					</TabsContent>

					{/* Settings Tab */}
					<TabsContent value="settings">
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center gap-2">
									<Shield className="h-5 w-5" />
									Profile Settings
								</CardTitle>
							</CardHeader>
							<CardContent className="space-y-4">
								<div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
									<div>
										<h3 className="font-medium">Profile Status</h3>
										<p className="text-sm text-gray-600">
											Your profile is currently {vendor.status}
										</p>
									</div>
									<Badge
										variant={
											vendor.status === 'active' ? 'default' : 'secondary'
										}>
										{vendor.status}
									</Badge>
								</div>

								<div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
									<div>
										<h3 className="font-medium">Profile Completion</h3>
										<p className="text-sm text-gray-600">
											{calculateProfileCompletion(vendor)}% complete
										</p>
									</div>
									<div className="text-right">
										<div className="text-2xl font-bold text-blue-600">
											{calculateProfileCompletion(vendor)}%
										</div>
										<div className="text-xs text-gray-500">Complete</div>
									</div>
								</div>

								<div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
									<div>
										<h3 className="font-medium">Verification Status</h3>
										<p className="text-sm text-gray-600">
											{vendor.isVerified ? 'Verified' : 'Not verified'}
										</p>
									</div>
									<Badge variant={vendor.isVerified ? 'default' : 'secondary'}>
										{vendor.isVerified ? 'Verified' : 'Pending'}
									</Badge>
								</div>

								{vendor.rejectionReason && (
									<div className="p-4 bg-red-50 border border-red-200 rounded-lg">
										<h3 className="font-medium text-red-800 mb-2">
											Rejection Reason
										</h3>
										<p className="text-red-700">{vendor.rejectionReason}</p>
									</div>
								)}

								<div className="p-4 bg-gray-50 rounded-lg">
									<h3 className="font-medium mb-2">Portfolio Statistics</h3>
									<div className="grid grid-cols-2 gap-4 text-sm">
										<div>
											<p className="text-gray-600">Portfolio Images</p>
											<p className="font-semibold">
												{vendor.images?.portfolio?.length || 0}
											</p>
										</div>
										<div>
											<p className="text-gray-600">Profile Images</p>
											<p className="font-semibold">
												{(vendor.images?.profileImage ? 1 : 0) +
													(vendor.images?.coverImage ? 1 : 0)}
											</p>
										</div>
									</div>
								</div>
							</CardContent>
						</Card>
					</TabsContent>
				</Tabs>
			</div>
		</div>
	);
};

export default VendorDetail;
